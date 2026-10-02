import catchAsync from '../utils/catchAsync.js';
import AppError from '../utils/AppError.js';
import sitemapService from '../services/sitemapService.js';
import pseoService from '../services/pseoService.js';

const sendXml = (res, xml) => {
  res.set({
    'Content-Type': 'application/xml; charset=utf-8',
    // Crawlers re-fetch sitemaps on their own schedule; an hour of edge/browser
    // caching matches how often the server rebuilds them.
    'Cache-Control': 'public, max-age=3600',
  });
  res.status(200).send(xml);
};

/** GET /api/v1/seo/sitemap.xml — served publicly as www.buyntra.in/sitemap.xml */
export const getSitemapIndex = catchAsync(async (req, res) => {
  sendXml(res, await sitemapService.renderIndex());
});

/** GET /api/v1/seo/sitemaps/:file — e.g. pages.xml, shops-1.xml, products-2.xml */
export const getSitemapFile = catchAsync(async (req, res, next) => {
  const xml = await sitemapService.renderFile(req.params.file);
  if (!xml) return next(new AppError('Sitemap not found', 404));
  sendXml(res, xml);
});

/** GET /api/v1/admin/seo/programmatic — admin only. The programmatic-SEO audit. */
export const getProgrammaticSeoAudit = catchAsync(async (req, res) => {
  res.status(200).json({ status: 'success', data: await pseoService.getAudit() });
});
