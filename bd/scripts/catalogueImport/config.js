import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));

export const BD_ROOT = path.resolve(here, '..', '..');
export const REPO_ROOT = path.resolve(BD_ROOT, '..');

export const DEFAULTS = {
  cataloguesDir: path.join(REPO_ROOT, 'catalogues'),
  reportDir: path.join(BD_ROOT, 'reports'),
  manifestName: 'catalogue-manifest.json',
  pageBatchSize: 20,
};

// Unit normalization required by the MasterProduct schema (unit.type/value are
// mandatory). This is an importer rule, not an extracted specification.
export const SYSTEM_UNIT = { unitType: 'piece', unitValue: 1, unitLabel: '1 piece' };

// Same processImage() settings the admin catalog controller uses for uploads
// (adminCatalogController.js: processSingleAsset / processGalleryAssets).
export const IMAGE_SETTINGS = {
  primary: { width: 600, height: 600, format: 'jpeg', quality: 82 },
  gallery: { width: 900, height: 900, format: 'jpeg', quality: 84 },
};

// MongoDB rejects documents over 16 MiB. updateMasterProduct() writes an AuditLog
// containing BOTH the before and after copy of the product, so a product must stay
// well under half the limit for its audit entry to fit as well.
export const MONGO_DOC_LIMIT_BYTES = 16 * 1024 * 1024;
export const MAX_PRODUCT_DOC_BYTES = 7 * 1024 * 1024;

// Image filtering thresholds (PDF points are 1/72 inch).
export const IMAGE_FILTERS = {
  minRenderedPt: 60, // smaller on the page than ~2 cm → icon/bullet
  minPixels: 120, // smaller than 120px on either side → icon/bullet
  maxAspectRatio: 3.5, // wider/taller than 3.5:1 → banner or logo strip
  fullPageAreaRatio: 0.6, // covers ≥60% of the page → background or page scan
  repeatedPageThreshold: 3, // same image on ≥3 pages of one PDF → logo/decoration
  minChannelStdDev: 4, // almost single-colour → blank box / gradient
};

// Two products whose distance to an image differs by less than this are
// considered equally likely owners → IMAGE_MAPPING_UNCERTAIN.
export const IMAGE_ASSOCIATION_MARGIN_PT = 25;

export const STATUS = {
  READY_FOR_IMPORT: 'READY_FOR_IMPORT',
  IMPORTED: 'IMPORTED',
  SKIPPED_DUPLICATE: 'SKIPPED_DUPLICATE',
  REVIEW_REQUIRED: 'REVIEW_REQUIRED',
  ERROR: 'ERROR',
};

export const REVIEW_REASONS = {
  MISSING_REQUIRED_PRICE: 'MISSING_REQUIRED_PRICE',
  PRICE_AMBIGUOUS: 'PRICE_AMBIGUOUS',
  MISSING_CATEGORY: 'MISSING_CATEGORY',
  MISSING_BRAND: 'MISSING_BRAND',
  REQUIRED_FIELD_MISSING: 'REQUIRED_FIELD_MISSING',
  CONFLICTING_SPECIFICATIONS: 'CONFLICTING_SPECIFICATIONS',
  EXISTING_PRODUCT_CONFLICT: 'EXISTING_PRODUCT_CONFLICT',
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  IMAGE_TOO_LARGE: 'IMAGE_TOO_LARGE',
  IMAGE_MAPPING_UNCERTAIN: 'IMAGE_MAPPING_UNCERTAIN',
};

const USAGE = `
Usage (from bd/):
  npm run import:catalogues -- --dry-run [options]
  npm run import:catalogues -- --confirm-production [options]
  npm run import:catalogues -- --inspect-only

Options:
  --dir <path>          Catalogue folder (default: <repo>/catalogues)
  --file <name.pdf>     Only process this PDF
  --batch-size <n>      Pages per batch (default ${DEFAULTS.pageBatchSize})
  --max-pages <n>       Only process the first n pages of each PDF (sampling)
  --report-dir <path>   Report output folder (default: bd/reports)
  --offline             Dry run without connecting to MongoDB (extraction only)
  --debug-page <file.pdf>:<page>
                        Print the reconstructed text lines of one page and exit
`;

const readValue = (argv, index, flag) => {
  const value = argv[index + 1];
  if (!value || value.startsWith('--')) {
    throw new Error(`${flag} needs a value`);
  }
  return value;
};

const readPositiveInt = (argv, index, flag) => {
  const value = Number.parseInt(readValue(argv, index, flag), 10);
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${flag} must be a positive integer`);
  }
  return value;
};

export const parseArgs = (argv) => {
  const options = {
    dryRun: false,
    confirmProduction: false,
    inspectOnly: false,
    offline: false,
    dir: DEFAULTS.cataloguesDir,
    file: null,
    batchSize: DEFAULTS.pageBatchSize,
    maxPages: null,
    reportDir: DEFAULTS.reportDir,
    debugPage: null,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    switch (arg) {
      case '--dry-run': options.dryRun = true; break;
      case '--confirm-production': options.confirmProduction = true; break;
      case '--inspect-only': options.inspectOnly = true; break;
      case '--offline': options.offline = true; break;
      case '--dir': options.dir = path.resolve(readValue(argv, i, arg)); i += 1; break;
      case '--file': options.file = readValue(argv, i, arg); i += 1; break;
      case '--batch-size': options.batchSize = readPositiveInt(argv, i, arg); i += 1; break;
      case '--max-pages': options.maxPages = readPositiveInt(argv, i, arg); i += 1; break;
      case '--report-dir': options.reportDir = path.resolve(readValue(argv, i, arg)); i += 1; break;
      case '--debug-page': {
        const [file, page] = readValue(argv, i, arg).split(/:(?=\d+$)/);
        const pageNumber = Number.parseInt(page, 10);
        if (!file || !Number.isInteger(pageNumber)) {
          throw new Error('--debug-page expects <file.pdf>:<page>');
        }
        options.debugPage = { file, pageNumber };
        i += 1;
        break;
      }
      case '--help': case '-h':
        options.help = true; break;
      default:
        throw new Error(`Unknown option: ${arg}`);
    }
  }

  if (options.help) {
    return options;
  }

  const modes = [options.dryRun, options.confirmProduction, options.inspectOnly, Boolean(options.debugPage)]
    .filter(Boolean).length;
  if (modes !== 1) {
    throw new Error('Choose exactly one of --dry-run, --confirm-production, --inspect-only, --debug-page');
  }
  if (options.offline && !options.dryRun) {
    throw new Error('--offline is only allowed with --dry-run');
  }
  if (options.confirmProduction && options.maxPages) {
    throw new Error('--max-pages is for sampling and cannot be used with --confirm-production');
  }

  return options;
};

export { USAGE };
