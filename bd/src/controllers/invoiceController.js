import catchAsync from '../utils/catchAsync.js';
import AppError from '../utils/AppError.js';
import Order from '../models/Order.js';
import InvoiceService from '../services/invoiceService.js';

export const downloadInvoice = catchAsync(async (req, res, next) => {
  const { orderId } = req.params;
  const userId = req.user.id;

  const order = await Order.findById(orderId)
    .select('orderNumber paymentStatus invoice customer shop')
    .populate('shop', 'owner')
    .populate('customer', '_id');

  if (!order) {
    return next(new AppError('Order not found', 404));
  }

  const isCustomer = order.customer?._id?.toString() === userId;
  const isShopOwner = order.shop?.owner?.toString() === userId;
  const isAdmin = req.user.role === 'admin';

  if (!isCustomer && !isShopOwner && !isAdmin) {
    return next(new AppError('You are not authorized to access this invoice', 403));
  }

  if (order.paymentStatus !== 'success' && !order.invoice?.file?.size) {
    return next(new AppError('Invoice is only available for paid orders', 400));
  }

  if (!order.invoice?.file?.size) {
    await InvoiceService.generateAndDeliverInvoice(orderId);
  }

  const invoiceOrder = await Order.findById(orderId)
    .select('orderNumber invoice +invoice.file.data');

  const invoiceFile = invoiceOrder?.invoice?.file;

  if (!invoiceFile?.data?.length) {
    return next(new AppError('Invoice is not available at this time', 404));
  }

  const filename = invoiceFile.filename || `invoice-${invoiceOrder.orderNumber}.pdf`;

  res.setHeader('Content-Type', invoiceFile.contentType || 'application/pdf');
  res.setHeader('Content-Length', invoiceFile.size || invoiceFile.data.length);
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  res.send(invoiceFile.data);
});
