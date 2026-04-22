import mongoose from 'mongoose';
import CreditAccount from '../models/CreditAccount.js';
import Order from '../models/Order.js';
import Shop from '../models/Shop.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import {
  CREDIT_ACCOUNT_STATUS,
  ORDER_STATUS,
  PAYMENT_METHODS,
} from '../config/constants.js';

class CreditAccountService {
  async getAccountsSummary(match) {
    const [summary] = await CreditAccount.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalAccounts: { $sum: 1 },
          requestedAccounts: {
            $sum: {
              $cond: [{ $eq: ['$status', CREDIT_ACCOUNT_STATUS.REQUESTED] }, 1, 0],
            },
          },
          approvedAccounts: {
            $sum: {
              $cond: [{ $eq: ['$status', CREDIT_ACCOUNT_STATUS.APPROVED] }, 1, 0],
            },
          },
          blockedAccounts: {
            $sum: {
              $cond: [
                {
                  $in: ['$status', [CREDIT_ACCOUNT_STATUS.REJECTED, CREDIT_ACCOUNT_STATUS.SUSPENDED]],
                },
                1,
                0,
              ],
            },
          },
          totalOutstanding: { $sum: '$outstandingAmount' },
          totalCreditLimit: { $sum: '$creditLimit' },
          totalAvailableCredit: { $sum: '$availableCredit' },
        },
      },
    ]);

    return summary || {
      totalAccounts: 0,
      requestedAccounts: 0,
      approvedAccounts: 0,
      blockedAccounts: 0,
      totalOutstanding: 0,
      totalCreditLimit: 0,
      totalAvailableCredit: 0,
    };
  }

  async syncAccountLedger(accountOrId, session = null) {
    const accountId =
      accountOrId && typeof accountOrId === 'object' && accountOrId._id
        ? accountOrId._id
        : accountOrId;

    const account =
      accountOrId && typeof accountOrId.save === 'function'
        ? accountOrId
        : await CreditAccount.findById(accountId).session(session);

    if (!account) {
      throw new AppError('Credit account not found', 404);
    }

    const [totals] = await Order.aggregate([
      {
        $match: {
          shop: new mongoose.Types.ObjectId(account.shop),
          customer: new mongoose.Types.ObjectId(account.customer),
          paymentMethod: PAYMENT_METHODS.PAY_LATER,
        },
      },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalBilled: { $sum: '$totalAmount' },
          totalCollected: { $sum: '$amountPaid' },
          outstandingAmount: {
            $sum: {
              $cond: [
                {
                  $not: [
                    { $in: ['$status', [ORDER_STATUS.CANCELLED, ORDER_STATUS.REJECTED]] },
                  ],
                },
                '$amountDue',
                0,
              ],
            },
          },
          openOrdersCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $gt: ['$amountDue', 0] },
                    {
                      $not: [
                        { $in: ['$status', [ORDER_STATUS.CANCELLED, ORDER_STATUS.REJECTED]] },
                      ],
                    },
                  ],
                },
                1,
                0,
              ],
            },
          },
          lastOrderAt: { $max: '$createdAt' },
          lastPaymentAt: { $max: '$paymentSummary.lastPaymentAt' },
        },
      },
    ]).session(session);

    account.totalOrders = totals?.totalOrders || 0;
    account.totalBilled = totals?.totalBilled || 0;
    account.totalCollected = totals?.totalCollected || 0;
    account.outstandingAmount = totals?.outstandingAmount || 0;
    account.openOrdersCount = totals?.openOrdersCount || 0;
    account.lastOrderAt = totals?.lastOrderAt || null;
    account.lastPaymentAt = totals?.lastPaymentAt || null;
    account.availableCredit = Math.max((account.creditLimit || 0) - (account.outstandingAmount || 0), 0);

    await account.save(session ? { session } : {});
    return account;
  }

  async syncCustomerShopAccount(shopId, customerId, session = null) {
    const account = await CreditAccount.findOne({ shop: shopId, customer: customerId }).session(session);
    if (!account) {
      return null;
    }

    return this.syncAccountLedger(account, session);
  }

  async getMyAccounts(customerId, query = {}) {
    const { status } = query;
    const filter = { customer: customerId };

    if (status) {
      filter.status = status;
    }

    const accounts = await CreditAccount.find(filter).select('_id');
    for (const account of accounts) {
      await this.syncAccountLedger(account._id);
    }

    const [freshAccounts, summary] = await Promise.all([
      CreditAccount.find(filter)
        .populate('shop', 'name address images contactNumber')
        .populate('approvedBy', 'fullName')
        .sort({ updatedAt: -1 })
        .lean(),
      this.getAccountsSummary({ customer: new mongoose.Types.ObjectId(customerId) }),
    ]);

    return { accounts: freshAccounts, summary };
  }

  async getCustomerAccountForShop(customerId, shopId) {
    const existing = await CreditAccount.findOne({ customer: customerId, shop: shopId });
    if (!existing) {
      return { account: null, eligibleForPayLater: false };
    }

    await this.syncAccountLedger(existing._id);

    const account = await CreditAccount.findById(existing._id)
      .populate('shop', 'name address images contactNumber')
      .populate('approvedBy', 'fullName')
      .lean();

    return {
      account,
      eligibleForPayLater:
        account.status === CREDIT_ACCOUNT_STATUS.APPROVED &&
        account.isActive &&
        account.availableCredit > 0,
    };
  }

  async requestCreditAccount(customerId, payload) {
    const { shopId, requestedLimit, notes } = payload;

    const shop = await Shop.findOne({
      _id: shopId,
      status: 'approved',
      isActive: true,
    });

    if (!shop) {
      throw new AppError('Shop not found or inactive', 404);
    }

    let account = await CreditAccount.findOne({ customer: customerId, shop: shopId });

    if (!account) {
      account = await CreditAccount.create({
        customer: customerId,
        shop: shopId,
        requestedLimit: Number(requestedLimit) || 0,
        customerNotes: notes,
        requestedAt: new Date(),
        requestedBy: customerId,
        status: CREDIT_ACCOUNT_STATUS.REQUESTED,
      });
    } else {
      if (account.status === CREDIT_ACCOUNT_STATUS.APPROVED && account.isActive) {
        throw new AppError('This shop has already approved pay later for you', 400);
      }

      account.status = CREDIT_ACCOUNT_STATUS.REQUESTED;
      account.isActive = true;
      account.requestedAt = new Date();
      account.requestedBy = customerId;
      account.requestedLimit = Number(requestedLimit) || account.requestedLimit || 0;
      account.customerNotes = notes || account.customerNotes;
      account.statusReason = undefined;
      account.rejectedAt = undefined;
      account.rejectedBy = undefined;
      account.suspendedAt = undefined;
      account.suspendedBy = undefined;
      await account.save();
    }

    return CreditAccount.findById(account._id)
      .populate('shop', 'name address images contactNumber')
      .lean();
  }

  async getShopAccounts(shopId, query = {}) {
    const { status, search } = query;
    const filter = { shop: shopId };

    if (status) {
      filter.status = status;
    }

    if (search?.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      const matchedCustomers = await User.find({
        $or: [{ fullName: regex }, { email: regex }, { phone: regex }],
      }).select('_id');

      filter.customer = { $in: matchedCustomers.map((customer) => customer._id) };
    }

    const accounts = await CreditAccount.find(filter).select('_id');
    for (const account of accounts) {
      await this.syncAccountLedger(account._id);
    }

    const [freshAccounts, summary] = await Promise.all([
      CreditAccount.find(filter)
        .populate('customer', 'fullName email phone')
        .populate('approvedBy', 'fullName')
        .sort({ status: 1, outstandingAmount: -1, updatedAt: -1 })
        .lean(),
      this.getAccountsSummary({ shop: new mongoose.Types.ObjectId(shopId) }),
    ]);

    return { accounts: freshAccounts, summary };
  }

  async approveCreditAccount(accountId, shopId, userId, payload) {
    const account = await CreditAccount.findOne({ _id: accountId, shop: shopId });

    if (!account) {
      throw new AppError('Credit account not found', 404);
    }

    await this.syncAccountLedger(account._id);
    const freshAccount = await CreditAccount.findById(account._id);
    const creditLimit = Number(payload.creditLimit);

    if (creditLimit < (freshAccount.outstandingAmount || 0)) {
      throw new AppError('Credit limit cannot be lower than current outstanding amount', 400);
    }

    freshAccount.status = CREDIT_ACCOUNT_STATUS.APPROVED;
    freshAccount.isActive = true;
    freshAccount.creditLimit = creditLimit;
    freshAccount.availableCredit = Math.max(creditLimit - (freshAccount.outstandingAmount || 0), 0);
    freshAccount.ownerNotes = payload.notes || freshAccount.ownerNotes;
    freshAccount.statusReason = payload.notes || freshAccount.statusReason;
    freshAccount.approvedAt = new Date();
    freshAccount.approvedBy = userId;
    freshAccount.rejectedAt = undefined;
    freshAccount.rejectedBy = undefined;
    freshAccount.suspendedAt = undefined;
    freshAccount.suspendedBy = undefined;

    await freshAccount.save();
    return CreditAccount.findById(freshAccount._id)
      .populate('customer', 'fullName email phone')
      .lean();
  }

  async rejectCreditAccount(accountId, shopId, userId, reason) {
    const account = await CreditAccount.findOne({ _id: accountId, shop: shopId });

    if (!account) {
      throw new AppError('Credit account not found', 404);
    }

    if (account.status !== CREDIT_ACCOUNT_STATUS.REQUESTED) {
      throw new AppError('Only pending requests can be rejected', 400);
    }

    account.status = CREDIT_ACCOUNT_STATUS.REJECTED;
    account.isActive = false;
    account.statusReason = reason;
    account.rejectedAt = new Date();
    account.rejectedBy = userId;
    await account.save();

    return CreditAccount.findById(account._id)
      .populate('customer', 'fullName email phone')
      .lean();
  }

  async suspendCreditAccount(accountId, shopId, userId, reason) {
    const account = await CreditAccount.findOne({ _id: accountId, shop: shopId });

    if (!account) {
      throw new AppError('Credit account not found', 404);
    }

    if (account.status !== CREDIT_ACCOUNT_STATUS.APPROVED) {
      throw new AppError('Only approved accounts can be suspended', 400);
    }

    account.status = CREDIT_ACCOUNT_STATUS.SUSPENDED;
    account.isActive = false;
    account.statusReason = reason;
    account.suspendedAt = new Date();
    account.suspendedBy = userId;
    await account.save();

    return CreditAccount.findById(account._id)
      .populate('customer', 'fullName email phone')
      .lean();
  }

  async updateCreditAccountSettings(accountId, shopId, payload) {
    const account = await CreditAccount.findOne({ _id: accountId, shop: shopId });

    if (!account) {
      throw new AppError('Credit account not found', 404);
    }

    await this.syncAccountLedger(account._id);
    const freshAccount = await CreditAccount.findById(account._id);

    if (payload.creditLimit != null && payload.creditLimit !== '') {
      const creditLimit = Number(payload.creditLimit);

      if (creditLimit < (freshAccount.outstandingAmount || 0)) {
        throw new AppError('Credit limit cannot be lower than current outstanding amount', 400);
      }

      freshAccount.creditLimit = creditLimit;
      freshAccount.availableCredit = Math.max(creditLimit - (freshAccount.outstandingAmount || 0), 0);
    }

    if (payload.notes !== undefined) {
      freshAccount.ownerNotes = payload.notes;
    }

    await freshAccount.save();
    return CreditAccount.findById(freshAccount._id)
      .populate('customer', 'fullName email phone')
      .lean();
  }

  async assertEligibleForPayLater(customerId, shopId, orderAmount, session = null) {
    const account = await CreditAccount.findOne({
      customer: customerId,
      shop: shopId,
      status: CREDIT_ACCOUNT_STATUS.APPROVED,
      isActive: true,
    }).session(session);

    if (!account) {
      throw new AppError(
        'Pay later is not enabled for this shop. Ask the shop owner to approve your credit account first.',
        403
      );
    }

    await this.syncAccountLedger(account, session);
    const freshAccount = await CreditAccount.findById(account._id).session(session);

    if ((freshAccount.availableCredit || 0) < Number(orderAmount)) {
      throw new AppError(
        `This order exceeds your available credit of INR ${Number(freshAccount.availableCredit || 0).toFixed(2)}`,
        400
      );
    }

    return freshAccount;
  }
}

export default new CreditAccountService();
