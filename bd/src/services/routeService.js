import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';
import Shop from '../models/Shop.js';
import Payment from '../models/Payment.js';
import Order from '../models/Order.js';
import {
  ROUTE_ACTIVATION_STATUS,
  ROUTE_DOCUMENT_TYPES,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  ORDER_STATUS,
} from '../config/constants.js';
import {
  isRazorpayConfigured,
  createLinkedAccount,
  fetchLinkedAccount,
  createStakeholder,
  requestRouteProduct,
  fetchRouteProduct,
  updateRouteProduct,
  uploadLinkedAccountDocument,
  uploadStakeholderDocument,
  fetchPaymentTransfers,
  fetchOrderTransfers,
  releaseTransfer,
  reverseTransfer,
} from '../config/razorpay.js';

/**
 * RouteService — everything to do with a shop's Razorpay Route "linked account",
 * through which a customer's payment settles directly to the shopkeeper's own bank
 * account rather than to the single platform account.
 *
 * Onboarding is a four-step Razorpay flow: create the linked account, create the
 * stakeholder (owner), request the "route" product, then submit the settlement bank
 * account. Razorpay reviews it and the product's `activation_status` progresses to
 * `activated`, at which point payments can be routed.
 */
// The Razorpay SDK rejects with a plain object { statusCode, error: { code,
// description, field } } rather than an Error, so error.message is undefined. Direct
// axios calls (document upload) reject with an axios error. Pull the human-readable
// reason out of whichever shape we got.
const describeRazorpayError = (error) => {
  if (!error) return 'Unknown error';
  // SDK-normalized shape
  if (error.error?.description) {
    return error.error.field
      ? `${error.error.description} (${error.error.field})`
      : error.error.description;
  }
  // Axios error from a direct REST call
  const apiErr = error.response?.data?.error;
  if (apiErr?.description) {
    return apiErr.field ? `${apiErr.description} (${apiErr.field})` : apiErr.description;
  }
  return error.message || 'Unknown error';
};

class RouteService {
  // Platform commission kept on each order, as a percentage (0 = 100% to the shop).
  // Configurable so a cut can be introduced later without code changes.
  getCommissionPercent() {
    const raw = Number(process.env.PLATFORM_COMMISSION_PERCENT);
    if (!Number.isFinite(raw) || raw < 0) return 0;
    return Math.min(raw, 100);
  }

  // Map Razorpay's product activation_status onto our own enum.
  _mapActivationStatus(razorpayStatus) {
    switch (razorpayStatus) {
      case 'requested':
        return ROUTE_ACTIVATION_STATUS.REQUESTED;
      case 'under_review':
        return ROUTE_ACTIVATION_STATUS.UNDER_REVIEW;
      case 'needs_clarification':
        return ROUTE_ACTIVATION_STATUS.NEEDS_CLARIFICATION;
      case 'activated':
        return ROUTE_ACTIVATION_STATUS.ACTIVATED;
      case 'suspended':
        return ROUTE_ACTIVATION_STATUS.SUSPENDED;
      case 'rejected':
        return ROUTE_ACTIVATION_STATUS.REJECTED;
      default:
        return ROUTE_ACTIVATION_STATUS.CREATED;
    }
  }

  // Only ever expose a safe view of the route sub-document to the client.
  toPublic(shop) {
    const r = shop.razorpayRoute || {};
    return {
      activationStatus: r.activationStatus || ROUTE_ACTIVATION_STATUS.NOT_ONBOARDED,
      isActive: shop.canReceiveDirectPayments(),
      hasAccount: Boolean(r.accountId),
      hasStakeholder: Boolean(r.stakeholderId),
      hasProduct: Boolean(r.productId),
      // Account exists but the owner or payout-product step didn't complete — the
      // page shows the details form again so the shopkeeper can resume.
      needsSetupResume: Boolean(r.accountId) && !(r.stakeholderId && r.productId),
      setupError: r.setupError || null,
      hasBankAccount: Boolean(r.bankAccount?.last4),
      bankAccount: r.bankAccount
        ? {
            last4: r.bankAccount.last4,
            ifsc: r.bankAccount.ifsc,
            beneficiaryName: r.bankAccount.beneficiaryName,
          }
        : null,
      requirements: Array.isArray(r.requirements) ? r.requirements : [],
      documents: (r.documents || []).map((d) => ({
        type: d.type,
        fileName: d.fileName,
        uploadedAt: d.uploadedAt,
      })),
      commissionPercent: this.getCommissionPercent(),
      onboardedAt: r.onboardedAt || null,
      activatedAt: r.activatedAt || null,
      lastSyncedAt: r.lastSyncedAt || null,
    };
  }

  // Persist the latest activation_status + requirements from a product-config object.
  async _persistFromProduct(shop, product) {
    const status = this._mapActivationStatus(product?.activation_status);
    shop.razorpayRoute.productId = product?.id || shop.razorpayRoute.productId;
    shop.razorpayRoute.activationStatus = status;
    shop.razorpayRoute.requirements = Array.isArray(product?.requirements)
      ? product.requirements
      : [];
    shop.razorpayRoute.lastSyncedAt = new Date();
    if (status === ROUTE_ACTIVATION_STATUS.ACTIVATED && !shop.razorpayRoute.activatedAt) {
      shop.razorpayRoute.activatedAt = new Date();
    }
    await shop.save();
    return shop;
  }

  _sanitizePhone(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    return digits.slice(-10); // Razorpay expects a 10-digit Indian number
  }

  // Razorpay's contact_name / stakeholder name allow ONLY alphabets, digits and
  // spaces (no dots, hyphens, apostrophes) and must be 4–255 chars. Strip anything
  // else and collapse whitespace so common inputs like "Md. Afroz" still pass.
  _cleanPersonName(name) {
    return String(name || '')
      .replace(/[^a-zA-Z0-9 ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Business / customer-facing names are less strict but still reject links, emails
  // and HTML. Keep letters, digits, spaces and common business punctuation.
  _cleanBusinessName(name) {
    return String(name || '')
      .replace(/[^a-zA-Z0-9 &.,'\-/()]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Map the shop's own business category onto a valid Razorpay category/subcategory
  // pair (Razorpay rejects unknown pairs). Verified against Razorpay's Route business
  // category/sub-category appendix. Falls back to a generic marketplace listing.
  _mapShopCategory(shopCategory) {
    const MAP = {
      grocery: { category: 'ecommerce', subcategory: 'grocery' },
      dairy: { category: 'ecommerce', subcategory: 'grocery' },
      electronics: { category: 'ecommerce', subcategory: 'electronics_and_furniture' },
      mobile_accessories: { category: 'ecommerce', subcategory: 'electronics_and_furniture' },
      fashion: { category: 'ecommerce', subcategory: 'fashion_and_lifestyle' },
      textile: { category: 'ecommerce', subcategory: 'fashion_and_lifestyle' },
      footwear: { category: 'ecommerce', subcategory: 'shoe_stores_retail' },
      pharmacy: { category: 'ecommerce', subcategory: 'ecommerce_marketplace' },
      ayurveda: { category: 'ecommerce', subcategory: 'ecommerce_marketplace' },
      health_fitness: { category: 'ecommerce', subcategory: 'sports_products' },
      baby_products: { category: 'ecommerce', subcategory: 'baby_products' },
      personal_care: { category: 'ecommerce', subcategory: 'cosmetic_stores' },
      restaurant: { category: 'food', subcategory: 'restaurant' },
      bakery: { category: 'food', subcategory: 'bakeries' },
      paan_tobacco: { category: 'ecommerce', subcategory: 'tobacco' },
      stationery: { category: 'ecommerce', subcategory: 'school_supplies_and_stationery' },
      hardware: { category: 'ecommerce', subcategory: 'hardware_equipment_and_supply_stores' },
      furniture: { category: 'ecommerce', subcategory: 'home_furnishing_stores' },
      jewellery: { category: 'ecommerce', subcategory: 'jewellery_and_watch_stores' },
      vegetables_fruits: { category: 'ecommerce', subcategory: 'grocery' },
      meat_seafood: { category: 'ecommerce', subcategory: 'meat_supply_stores' },
      salon: { category: 'services', subcategory: 'barber_and_beauty_shops' },
    };
    return MAP[shopCategory] || { category: 'ecommerce', subcategory: 'ecommerce_marketplace' };
  }

  // A PAN's 4th character encodes the holder's entity type. Razorpay validates that
  // it matches the chosen business_type, so we check it before the API call and give
  // a precise message instead of a gateway 502.
  _validatePanForBusinessType(pan, businessType) {
    const clean = String(pan || '').toUpperCase().trim();
    if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(clean)) {
      throw new AppError('PAN is invalid. It must look like AAAAA0000A.', 400);
    }

    const holderChar = clean[3];
    const HOLDER_BY_CHAR = {
      P: 'an individual', C: 'a company', H: 'a HUF', F: 'a firm / partnership / LLP',
      A: 'an association of persons', T: 'a trust', B: 'a body of individuals',
      L: 'a local authority', J: 'an artificial juridical person', G: 'a government entity',
    };
    // Which PAN 4th-letters are acceptable for each business type.
    const ALLOWED = {
      individual: ['P'],
      proprietorship: ['P'],
      not_yet_registered: ['P'],
      partnership: ['F'],
      llp: ['F'],
      private_limited: ['C'],
      public_limited: ['C'],
      trust: ['T'],
      society: ['A', 'T'],
      ngo: ['A', 'T'],
      huf: ['H'],
    };
    const allowed = ALLOWED[businessType];
    if (allowed && !allowed.includes(holderChar)) {
      const expected = {
        P: 'P (individual)', C: 'C (company)', F: 'F (firm)', T: 'T (trust)',
        A: 'A (association)', H: 'H (HUF)',
      };
      const needed = allowed.map((c) => expected[c] || c).join(' or ');
      throw new AppError(
        `This PAN belongs to ${HOLDER_BY_CHAR[holderChar] || 'an unknown entity'} (4th letter "${holderChar}"), ` +
          `which does not match business type "${businessType}". ` +
          `For "${businessType}", the PAN's 4th letter must be ${needed}. ` +
          `Use the matching PAN, or pick the business type that matches your PAN` +
          `${holderChar === 'P' ? ' (choose "Proprietorship" or "Individual" for a personal PAN).' : '.'}`,
        400
      );
    }
  }

  /**
   * Step 1–3: create the linked account, the stakeholder and request the route
   * product. Resumable: each step runs only if it hasn't succeeded yet, so a setup
   * where the stakeholder or product request failed can be completed later without
   * creating a duplicate account.
   */
  async onboard(shop, payload = {}) {
    if (!isRazorpayConfigured()) {
      throw new AppError('Payments are not configured on the server', 503);
    }
    const existing = shop.razorpayRoute || {};
    if (existing.accountId && existing.stakeholderId && existing.productId) {
      // Fully onboarded — just re-sync the current status.
      return this.refreshStatus(shop);
    }

    const {
      legalBusinessName,
      businessType,
      contactName,
      email,
      phone,
      pan,
      gst,
      category,
      subcategory,
      street1,
      street2,
      city,
      state,
      postalCode,
    } = payload;

    if (!legalBusinessName || !businessType || !contactName || !email || !phone || !pan) {
      throw new AppError(
        'Business name, type, contact name, email, phone and PAN are required to onboard',
        400
      );
    }

    // Diagnostic: exactly what was received (PAN masked). If you don't see this line
    // in the server log on an onboard attempt, the backend is running stale code.
    logger.info('Route onboard attempt', {
      shop: shop._id.toString(),
      businessType,
      panMasked: `${String(pan).slice(0, 4)}***${String(pan).slice(-1)}`,
      panHolderChar: String(pan).toUpperCase()[3],
    });

    // Razorpay rejects names with punctuation/symbols — clean and validate up front
    // so the shopkeeper gets a clear message instead of a gateway 502.
    const cleanContactName = this._cleanPersonName(contactName);
    if (cleanContactName.length < 4 || cleanContactName.length > 255) {
      throw new AppError(
        'Contact name must be 4–255 characters using only letters, digits and spaces (no dots or symbols)',
        400
      );
    }

    // The PAN's 4th letter must match the business type's entity category, or
    // Razorpay rejects it ("company pan field is invalid for business type: ...").
    this._validatePanForBusinessType(pan, businessType);
    const cleanLegalName = this._cleanBusinessName(legalBusinessName).slice(0, 200);
    if (cleanLegalName.length < 4) {
      throw new AppError('Legal business name must be at least 4 characters (as on your PAN/GST)', 400);
    }
    const cleanFacingName = (this._cleanBusinessName(shop.name) || cleanLegalName).slice(0, 255);

    const registered = {
      street1: String(street1 || shop.address?.street || '').trim().slice(0, 100),
      street2: String(street2 || '').trim().slice(0, 100),
      city: String(city || shop.address?.city || '').trim().slice(0, 100),
      state: String(state || shop.address?.state || '').trim().slice(0, 32),
      postal_code: String(postalCode || shop.address?.pincode || '').trim(),
      country: 'IN',
    };
    if (!registered.street1 || !registered.city || !registered.state || !registered.postal_code) {
      throw new AppError('A complete registered address (street, city, state and PIN code) is required', 400);
    }
    if (!/^[0-9]{6}$/.test(registered.postal_code)) {
      throw new AppError('PIN code must be exactly 6 digits', 400);
    }
    // Some Razorpay accounts require a non-empty address line 2. Fall back to the
    // city when the shopkeeper leaves it blank so onboarding still goes through.
    if (!registered.street2) {
      registered.street2 = registered.city;
    }
    const contactPhone = this._sanitizePhone(phone);

    // Razorpay distinguishes two PANs, and mixing them up is what caused
    // "company pan field is invalid for business type: …":
    //   • legal_info.pan  = the BUSINESS PAN — only valid for registered entities
    //     (company, partnership, LLP, trust…). It is REJECTED for individual /
    //     proprietorship, which have no separate business PAN.
    //   • stakeholder kyc.pan = the OWNER's PERSONAL PAN (4th letter "P").
    const INDIVIDUAL_TYPES = ['individual', 'proprietorship', 'not_yet_registered'];
    const isIndividualType = INDIVIDUAL_TYPES.includes(businessType);
    const primaryPan = String(pan).toUpperCase();

    // For individual/proprietorship the single PAN entered IS the owner's PAN. For a
    // registered entity the primary PAN is the business PAN, so the owner's personal
    // PAN can be supplied separately (optional).
    let ownerPan = null;
    if (isIndividualType) {
      ownerPan = primaryPan;
    } else if (payload.ownerPan) {
      ownerPan = String(payload.ownerPan).toUpperCase();
      if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(ownerPan) || ownerPan[3] !== 'P') {
        throw new AppError("The owner's personal PAN must be a personal PAN (4th letter 'P', e.g. AAAPA0000A)", 400);
      }
    }

    // Build legal_info only when there is something valid to send.
    const legalInfo = {};
    if (!isIndividualType) legalInfo.pan = primaryPan; // business PAN
    if (gst) legalInfo.gst = String(gst).toUpperCase();

    // Razorpay validates the category/subcategory pair against its own taxonomy.
    // Derive a valid pair from the shop's own business category, letting an explicit
    // payload override it.
    const mappedCat = this._mapShopCategory(shop.businessCategory);
    const finalCategory = category || mappedCat.category;
    const finalSubcategory = subcategory || mappedCat.subcategory;

    // 1) Linked account — only if we don't have one yet.
    if (!shop.razorpayRoute.accountId) {
      try {
        const account = await createLinkedAccount({
          email,
          phone: contactPhone,
          type: 'route',
          // Razorpay caps reference_id at 20 chars (its validator reports it as "code").
          // A Mongo ObjectId is 24 hex chars, so keep the last 20 — the random/counter
          // bytes, still unique per shop. We look shops up by accountId, not this.
          reference_id: shop._id.toString().slice(-20),
          legal_business_name: cleanLegalName,
          business_type: businessType,
          customer_facing_business_name: cleanFacingName,
          contact_name: cleanContactName,
          profile: {
            category: finalCategory,
            subcategory: finalSubcategory,
            addresses: { registered },
          },
          ...(Object.keys(legalInfo).length ? { legal_info: legalInfo } : {}),
        });

        shop.razorpayRoute.accountId = account.id;
        shop.razorpayRoute.activationStatus = ROUTE_ACTIVATION_STATUS.CREATED;
        shop.razorpayRoute.onboardedAt = new Date();
        await shop.save();
      } catch (error) {
        const reason = describeRazorpayError(error);
        logger.error('Route onboarding failed', { shop: shop._id.toString(), error: reason });
        throw new AppError(`Could not start Razorpay onboarding: ${reason}`, 502);
      }
    }
    const accountId = shop.razorpayRoute.accountId;
    const setupErrors = [];

    // 2) Stakeholder (owner / authorised signatory) — only if not created yet.
    if (!shop.razorpayRoute.stakeholderId) {
      // The stakeholder's residential street must be 10–255 chars (the account's
      // street1 has no minimum), so join the address lines and city if it's short.
      let residentialStreet = registered.street1;
      if (residentialStreet.length < 10) {
        residentialStreet = [registered.street1, registered.street2, registered.city]
          .filter(Boolean)
          .join(', ');
      }
      residentialStreet = residentialStreet.slice(0, 255);

      try {
        const stakeholder = await createStakeholder(accountId, {
          name: cleanContactName,
          email,
          phone: { primary: contactPhone },
          ...(ownerPan ? { kyc: { pan: ownerPan } } : {}),
          // Activation needs at least one stakeholder flagged as the authorised
          // signatory. A proprietor/individual is the executive; a company's
          // signatory is also a director.
          relationship: {
            executive: true,
            director: ['private_limited', 'public_limited'].includes(businessType),
          },
          addresses: {
            residential: {
              street: residentialStreet,
              city: registered.city,
              state: registered.state,
              postal_code: registered.postal_code,
              country: 'IN',
            },
          },
        });
        shop.razorpayRoute.stakeholderId = stakeholder.id;
      } catch (err) {
        const reason = describeRazorpayError(err);
        logger.error('Route stakeholder creation failed', { shop: shop._id.toString(), error: reason });
        setupErrors.push(`Owner details: ${reason}`);
      }
    }

    // 3) Request the "route" product configuration — only if not requested yet.
    if (!shop.razorpayRoute.productId) {
      try {
        const product = await requestRouteProduct(accountId, true);
        await this._persistFromProduct(shop, product);
      } catch (err) {
        const reason = describeRazorpayError(err);
        logger.error('Route product request failed', { shop: shop._id.toString(), error: reason });
        setupErrors.push(`Payout product: ${reason}`);
      }
    }

    // Surface a partial failure on the Account page instead of only in the logs, so
    // the shopkeeper can correct the details and resume; clear it once all succeed.
    shop.razorpayRoute.setupError = setupErrors.length ? setupErrors.join(' · ') : undefined;
    await shop.save();
    return this.toPublic(shop);
  }

  /**
   * Step 4: submit / update the settlement bank account on the route product. This
   * is what points payouts at the shopkeeper's own bank account.
   */
  async updateBankAccount(shop, { accountNumber, ifsc, beneficiaryName }) {
    if (!isRazorpayConfigured()) {
      throw new AppError('Payments are not configured on the server', 503);
    }
    if (!shop.razorpayRoute?.accountId || !shop.razorpayRoute?.productId) {
      throw new AppError('Complete business onboarding before adding a bank account', 400);
    }
    if (!accountNumber || !ifsc || !beneficiaryName) {
      throw new AppError('Account number, IFSC and beneficiary name are required', 400);
    }
    if (!/^[0-9]{5,20}$/.test(String(accountNumber))) {
      throw new AppError('Please provide a valid bank account number (5–20 digits)', 400);
    }
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(String(ifsc).toUpperCase())) {
      throw new AppError('Please provide a valid IFSC code', 400);
    }

    try {
      const product = await updateRouteProduct(
        shop.razorpayRoute.accountId,
        shop.razorpayRoute.productId,
        {
          settlements: {
            account_number: String(accountNumber),
            ifsc_code: String(ifsc).toUpperCase(),
            beneficiary_name: beneficiaryName,
          },
          // Route linked accounts reject an `ip` field here ("ip is/are not
          // required and should not be sent") — only tnc_accepted is sent.
          tnc_accepted: true,
        }
      );

      shop.razorpayRoute.bankAccount = {
        last4: String(accountNumber).slice(-4),
        ifsc: String(ifsc).toUpperCase(),
        beneficiaryName,
      };
      await this._persistFromProduct(shop, product);
      return this.toPublic(shop);
    } catch (error) {
      const reason = describeRazorpayError(error);
      logger.error('Route bank update failed', { shop: shop._id.toString(), error: reason });
      throw new AppError(`Could not save bank account: ${reason}`, 502);
    }
  }

  /**
   * Upload a KYC / business document. `target` is 'account' (default) or
   * 'stakeholder'. Razorpay returns a document id we keep for reference.
   */
  async uploadDocument(shop, file, documentType) {
    if (!isRazorpayConfigured()) {
      throw new AppError('Payments are not configured on the server', 503);
    }
    if (!shop.razorpayRoute?.accountId) {
      throw new AppError('Complete business onboarding before uploading documents', 400);
    }
    if (!file?.buffer) {
      throw new AppError('No document file provided', 400);
    }
    // Razorpay accepts a fixed, case-sensitive set of document types, each on its
    // own endpoint — so the target is decided here, never taken from the client.
    const target = ROUTE_DOCUMENT_TYPES[documentType];
    if (!target) {
      throw new AppError(`Unsupported document type "${documentType || ''}"`, 400);
    }

    const args = {
      buffer: file.buffer,
      fileName: file.originalname || `${documentType}.pdf`,
      mimeType: file.mimetype || 'application/octet-stream',
      documentType,
    };

    try {
      let result;
      if (target === 'stakeholder') {
        if (!shop.razorpayRoute.stakeholderId) {
          throw new AppError('No stakeholder exists for this account yet', 400);
        }
        result = await uploadStakeholderDocument(
          shop.razorpayRoute.accountId,
          shop.razorpayRoute.stakeholderId,
          args
        );
      } else {
        result = await uploadLinkedAccountDocument(shop.razorpayRoute.accountId, args);
      }

      const documentId =
        result?.[documentType]?.[0]?.id ||
        result?.documents?.[0]?.id ||
        result?.id ||
        null;

      shop.razorpayRoute.documents.push({
        type: documentType,
        documentId,
        fileName: args.fileName,
        uploadedAt: new Date(),
      });
      await shop.save();
      // A fresh document may move the review forward — pull the latest status.
      await this.refreshStatus(shop).catch(() => {});
      return this.toPublic(shop);
    } catch (error) {
      if (error instanceof AppError) throw error;
      const reason = describeRazorpayError(error);
      logger.error('Route document upload failed', { shop: shop._id.toString(), error: reason });
      throw new AppError(`Could not upload document: ${reason}`, 502);
    }
  }

  // Re-read the product configuration from Razorpay and persist status/requirements.
  async refreshStatus(shop) {
    if (!shop.razorpayRoute?.accountId) {
      return this.toPublic(shop);
    }
    try {
      if (shop.razorpayRoute.productId) {
        const product = await fetchRouteProduct(
          shop.razorpayRoute.accountId,
          shop.razorpayRoute.productId
        );
        await this._persistFromProduct(shop, product);
      } else {
        // No product id yet — at least confirm the account still exists.
        await fetchLinkedAccount(shop.razorpayRoute.accountId);
        shop.razorpayRoute.lastSyncedAt = new Date();
        await shop.save();
      }
    } catch (error) {
      logger.error('Route status refresh failed', { shop: shop._id.toString(), error: describeRazorpayError(error) });
    }
    return this.toPublic(shop);
  }

  /**
   * Re-sync a shop's activation status from Razorpay when it's not yet activated and
   * our copy is older than `maxAgeMs`. Called at checkout so a shop Razorpay has just
   * approved starts receiving routed payments without anyone pressing Refresh.
   */
  async refreshStatusIfStale(shop, maxAgeMs = 10 * 60 * 1000) {
    const r = shop?.razorpayRoute;
    if (!r?.accountId || !r.productId) return shop;
    if (r.activationStatus === ROUTE_ACTIVATION_STATUS.ACTIVATED) return shop;
    const last = r.lastSyncedAt ? new Date(r.lastSyncedAt).getTime() : 0;
    if (Date.now() - last < maxAgeMs) return shop;
    await this.refreshStatus(shop);
    return shop;
  }

  // The transactions/settlements list for the Account page: our own routed payments
  // for this shop. Before listing, settle anything the webhooks may have missed
  // (completed orders whose money is still held), so what's shown is current.
  async listTransactions(shopId, { limit = 50 } = {}) {
    await this.sweepPendingTransfers({ shopId }).catch((err) =>
      logger.error('Route sweep on transactions view failed', { shop: String(shopId), error: err.message })
    );

    const payments = await Payment.find({
      shop: shopId,
      method: PAYMENT_METHODS.RAZORPAY,
      'gatewayDetails.routeAccountId': { $exists: true, $ne: null },
    })
      .sort({ createdAt: -1 })
      .limit(Math.min(Number(limit) || 50, 100))
      .populate('order', 'orderNumber totalAmount status')
      .lean();

    return payments.map((p) => ({
      paymentNumber: p.paymentNumber,
      orderNumber: p.order?.orderNumber,
      amount: p.amount,
      transferredAmount: p.gatewayDetails?.routeTransferAmount
        ? p.gatewayDetails.routeTransferAmount / 100
        : null,
      status: p.status,
      transferStatus: p.gatewayDetails?.routeTransferStatus || 'pending',
      orderStatus: p.order?.status,
      date: p.paymentDate || p.createdAt,
    }));
  }

  /* --------------------------- transfer lifecycle --------------------------- */

  /**
   * Build the `transfers` array to attach to a Razorpay order so the captured money
   * is routed to this shop, held until the order completes. Returns null when the
   * shop is not Route-activated (payment then settles the old, single-account way).
   */
  buildOrderTransfers(shop, orderAmountRupees, order) {
    if (!shop?.canReceiveDirectPayments?.()) return null;

    const totalPaise = Math.round(orderAmountRupees * 100);
    const commissionPaise = Math.round((totalPaise * this.getCommissionPercent()) / 100);
    const transferPaise = totalPaise - commissionPaise;
    if (transferPaise <= 0) return null;

    return [
      {
        account: shop.razorpayRoute.accountId,
        amount: transferPaise,
        currency: 'INR',
        // Hold the money until the order is completed, so a rejected or cancelled
        // order can be cleanly reversed before it ever reaches the shopkeeper.
        on_hold: true,
        notes: {
          shopId: shop._id.toString(),
          ...(order?._id ? { orderId: order._id.toString() } : {}),
        },
      },
    ];
  }

  /**
   * Find and record the transfer Razorpay created for a routed payment.
   *
   * Razorpay creates order transfers asynchronously after capture, so a lookup made
   * the instant a payment is verified can come back empty. Rather than trusting that
   * single early attempt, every step that needs the transfer (release, refund, the
   * sweep) calls this, and it looks in both places Razorpay exposes it: the payment's
   * transfer list, then the order's. Returns the transfer id, or null if Razorpay has
   * not created it yet.
   */
  async resolveTransferForPayment(payment) {
    const gd = payment?.gatewayDetails;
    if (!gd?.routeAccountId) return null;
    if (gd.routeTransferId) return gd.routeTransferId;

    const pick = (list) =>
      (list || []).find((t) => t.recipient === gd.routeAccountId) || null;

    let transfer = null;
    if (gd.razorpayPaymentId) {
      transfer = pick(await fetchPaymentTransfers(gd.razorpayPaymentId).catch(() => []));
    }
    if (!transfer && gd.razorpayOrderId) {
      transfer = pick(await fetchOrderTransfers(gd.razorpayOrderId).catch(() => []));
    }
    if (!transfer) return null;

    gd.routeTransferId = transfer.id;
    gd.routeTransferAmount = transfer.amount;
    if (!['released', 'reversed'].includes(gd.routeTransferStatus)) {
      gd.routeTransferStatus =
        transfer.status === 'failed' ? 'failed' : transfer.on_hold ? 'held' : 'released';
    }
    await payment.save();
    return transfer.id;
  }

  // After a payment is verified (or captured via webhook / reconciliation), try to
  // record its transfer straight away. A miss here is fine: later steps resolve it.
  // Always reloads the payment: callers hand over documents bound to a transaction
  // session that has already ended, which can't be saved again.
  async captureTransferForPayment(paymentOrId) {
    const id = paymentOrId?._id || paymentOrId;
    try {
      const payment = await Payment.findById(id);
      if (payment) await this.resolveTransferForPayment(payment);
    } catch (error) {
      logger.error('Failed to capture route transfer for payment', {
        payment: String(id),
        error: describeRazorpayError(error),
      });
    }
  }

  /**
   * Release the held money for a completed order so Razorpay settles it to the shop.
   * Must be called from EVERY path that completes an order (shop complete, fulfilment
   * lifecycle, delivery console) — transfers are held with no end date, so a missed
   * call means the shopkeeper is never paid. Idempotent; returns how many released.
   */
  async releaseTransfersForOrder(orderId) {
    let released = 0;
    try {
      const payments = await Payment.find({
        order: orderId,
        method: PAYMENT_METHODS.RAZORPAY,
        status: PAYMENT_STATUS.SUCCESS,
        'gatewayDetails.routeAccountId': { $exists: true, $ne: null },
        'gatewayDetails.routeTransferStatus': { $nin: ['released', 'reversed', 'failed'] },
      });

      for (const payment of payments) {
        try {
          const transferId = await this.resolveTransferForPayment(payment);
          if (!transferId) {
            // Razorpay hasn't created the transfer yet. The transfer.processed webhook
            // or the next sweep will release it once it exists.
            logger.warn('Route transfer not created yet; will release later', {
              order: String(orderId),
              payment: payment._id.toString(),
            });
            continue;
          }
          if (payment.gatewayDetails.routeTransferStatus !== 'held') continue;

          await releaseTransfer(transferId);
          payment.gatewayDetails.routeTransferStatus = 'released';
          await payment.save();
          released += 1;
          logger.info('Released route transfer', { order: String(orderId), transfer: transferId });
        } catch (err) {
          logger.error('Failed to release route transfer', {
            order: String(orderId),
            payment: payment._id.toString(),
            error: describeRazorpayError(err),
          });
        }
      }
    } catch (error) {
      logger.error('releaseTransfersForOrder failed', { order: String(orderId), error: describeRazorpayError(error) });
    }
    return released;
  }

  // Pull a payment's routed money back from the shop's linked account (used as a
  // fallback when a refund with reverse_all can't be issued). Returns true on success.
  async reverseTransferForPayment(payment) {
    const transferId = await this.resolveTransferForPayment(payment);
    if (!transferId) return false;
    if (payment.gatewayDetails.routeTransferStatus === 'reversed') return true;
    await reverseTransfer(transferId);
    payment.gatewayDetails.routeTransferStatus = 'reversed';
    await payment.save();
    logger.info('Reversed route transfer', { payment: payment._id.toString(), transfer: transferId });
    return true;
  }

  /**
   * Catch-up for anything the webhooks missed (they are optional and may not be
   * configured): record transfers still unknown, and release those whose order has
   * since completed. Runs when a shop opens its Account page and from
   * `npm run route-sweep`. Bounded per call so a page load stays quick.
   */
  async sweepPendingTransfers({ shopId = null, limit = 25 } = {}) {
    const filter = {
      method: PAYMENT_METHODS.RAZORPAY,
      status: PAYMENT_STATUS.SUCCESS,
      'gatewayDetails.routeAccountId': { $exists: true, $ne: null },
      'gatewayDetails.routeTransferStatus': { $nin: ['released', 'reversed', 'failed'] },
    };
    if (shopId) filter.shop = shopId;

    const payments = await Payment.find(filter)
      .sort({ createdAt: 1 })
      .limit(limit)
      .populate('order', 'status');

    let released = 0;
    for (const payment of payments) {
      if (payment.order?.status === ORDER_STATUS.COMPLETED) {
        released += await this.releaseTransfersForOrder(payment.order._id);
      } else {
        await this.captureTransferForPayment(payment);
      }
    }
    return { checked: payments.length, released };
  }

  /* ------------------------------ Route webhooks ----------------------------- */

  // product.route.under_review / needs_clarification / activated — keep the shop's
  // activation status current without waiting for the shopkeeper to press Refresh.
  // Body shape: { account_id, payload: { merchant_product: { entity, data } } }.
  async handleProductWebhook(body) {
    const accountId = body?.account_id;
    const product = body?.payload?.merchant_product;
    if (!accountId || !product?.entity) return;

    const shop = await Shop.findOne({ 'razorpayRoute.accountId': accountId });
    if (!shop) {
      logger.warn('Route product webhook for unknown linked account', { accountId });
      return;
    }
    const requirements = Array.isArray(product.data?.requirements) ? product.data.requirements : [];
    await this._persistFromProduct(shop, {
      id: product.entity.id,
      activation_status: product.entity.activation_status,
      requirements,
    });
    logger.info('Route activation status updated via webhook', {
      shop: shop._id.toString(),
      status: shop.razorpayRoute.activationStatus,
    });
  }

  // transfer.processed / transfer.failed — record the transfer id the moment it
  // exists, and if the order already completed while we were waiting, release now.
  // Body shape: { payload: { transfer: { entity } } }; entity.source is the
  // order_xxx (order transfers) or pay_xxx it came from.
  async handleTransferWebhook(event, body) {
    const t = body?.payload?.transfer?.entity;
    if (!t?.id) return;

    let payment = await Payment.findOne({ 'gatewayDetails.routeTransferId': t.id });
    if (!payment && t.source?.startsWith('order_')) {
      payment = await Payment.findOne({ 'gatewayDetails.razorpayOrderId': t.source });
    }
    if (!payment && t.source?.startsWith('pay_')) {
      payment = await Payment.findOne({ 'gatewayDetails.razorpayPaymentId': t.source });
    }
    if (!payment) {
      logger.warn('Route transfer webhook for unknown payment', { transfer: t.id, source: t.source });
      return;
    }

    const gd = payment.gatewayDetails;
    gd.routeTransferId = t.id;
    gd.routeTransferAmount = t.amount;
    if (event === 'transfer.failed') {
      gd.routeTransferStatus = 'failed';
      // The money stays in the platform account — this needs a person to look at it.
      logger.error('Route transfer FAILED — funds remain in platform account', {
        payment: payment._id.toString(),
        transfer: t.id,
        error: t.error?.description || t.error?.reason || null,
      });
    } else if (!['released', 'reversed'].includes(gd.routeTransferStatus)) {
      gd.routeTransferStatus = t.on_hold ? 'held' : 'released';
    }
    await payment.save();

    if (event === 'transfer.processed' && gd.routeTransferStatus === 'held') {
      const order = await Order.findById(payment.order).select('status');
      if (order?.status === ORDER_STATUS.COMPLETED) {
        await this.releaseTransfersForOrder(payment.order);
      }
    }
  }
}

export default new RouteService();
