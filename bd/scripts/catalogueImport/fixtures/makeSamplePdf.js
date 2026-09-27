/**
 * Generates a synthetic catalogue PDF for testing the importer offline.
 * It contains only made-up products — never import it into a real database.
 *
 *   node scripts/catalogueImport/fixtures/makeSamplePdf.js <outDir>
 */
import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import puppeteer from 'puppeteer';

const outDir = path.resolve(process.argv[2] || './tmp-catalogue-fixture');

const solid = async (w, h, rgb, label) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <rect width="100%" height="100%" fill="rgb(${rgb.join(',')})"/>
    <circle cx="${w / 2}" cy="${h / 2}" r="${Math.min(w, h) / 3}" fill="white" opacity="0.6"/>
    <text x="10" y="30" font-size="24" fill="black">${label}</text></svg>`;
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return `data:image/png;base64,${png.toString('base64')}`;
};

const main = async () => {
  await fs.mkdir(outDir, { recursive: true });

  const logo = await solid(300, 60, [20, 60, 160], 'LOGO');
  const fanA = await solid(600, 600, [150, 90, 40], 'AF-1200');
  const fanB = await solid(600, 600, [60, 60, 60], 'BL-900');
  const fanC = await solid(500, 500, [200, 200, 210], 'TB-400');
  const award = await solid(500, 350, [230, 190, 40], 'AWARD');
  const bg = await solid(1240, 1754, [235, 240, 250], 'BG');

  const page = (body) => `<section class="page">${body}</section>`;
  const header = `<img class="logo" src="${logo}">`;

  const html = `<!doctype html><html><head><style>
    @page { size: A4; margin: 0 }
    body { margin: 0; font-family: Arial, sans-serif; }
    .page { width: 210mm; height: 297mm; position: relative; page-break-after: always; overflow: hidden; }
    .logo { position: absolute; top: 10mm; right: 10mm; width: 50mm; }
    h1 { font-size: 30px; margin: 0; padding: 25mm 15mm 5mm; }
    .prod { position: absolute; left: 15mm; width: 180mm; height: 110mm; }
    .prod img { position: absolute; left: 0; top: 0; width: 70mm; }
    .prod .txt { position: absolute; left: 80mm; top: 0; font-size: 13px; line-height: 1.5; }
    .prod h2 { font-size: 20px; margin: 0 0 4px; }
    .bg { position: absolute; inset: 0; width: 100%; height: 100%; }
    table { border-collapse: collapse; margin: 0 15mm; font-size: 13px; }
    td { border: 1px solid #999; padding: 4px 10px; }
  </style></head><body>
  ${page(`${header}<h1>About Aerowind Appliances</h1>
    <p style="padding:0 15mm">Founded in 1985, Aerowind is a leading manufacturer of electrical appliances.
    Our state-of-the-art factory produces millions of fans every year.</p>`)}

  ${page(`${header}<h1>Ceiling Fans</h1>
    <div class="prod" style="top:45mm"><img src="${fanA}"><div class="txt">
      <h2>Aerowind Breeze Plus</h2>
      Model No: AF-1200<br>Sweep: 1200 mm<br>Power: 28 W<br>Speed: 350 RPM<br>
      Air Delivery: 230 CMM<br>Star Rating: 5 Star<br>Motor: BLDC<br>
      Colours: Brown, Ivory<br>Warranty: 5 Years<br>MRP: ₹ 3,490
    </div></div>
    <div class="prod" style="top:165mm"><img src="${fanB}"><div class="txt">
      <h2>Aerowind Blade Lite</h2>
      Model No: BL-900<br>Sweep: 900 mm<br>Power: 50 W<br>Speed: 390 RPM<br>
      Air Delivery: 160 CMM<br>Colour: Black
    </div></div>`)}

  ${page(`${header}<h1>Table Fans</h1>
    <div class="prod" style="top:45mm"><img src="${fanC}"><div class="txt">
      <h2>Aerowind Table Breeze</h2>
      Model No: TB-400<br>Sweep: 400 mm<br>Power: 55 W<br>Remote: Yes<br>Price: Rs. 2,150
    </div></div>
    <h1 style="padding-top:165mm">Technical Specifications</h1>
    <table>
      <tr><td>Model</td><td>AF-1200</td><td>TB-400</td></tr>
      <tr><td>Dimensions</td><td>1200 x 350 mm</td><td>450 x 300 mm</td></tr>
      <tr><td>Material</td><td>Aluminium</td><td>ABS Plastic</td></tr>
    </table>`)}

  ${page(`${header}<h1>Our Awards</h1><img src="${award}" style="margin-left:15mm;width:120mm">
    <p style="padding:0 15mm">Winner of the National Energy Conservation Award.</p>`)}

  ${page(`<img class="bg" src="${bg}"><h1 style="position:relative">BEE Star Rating Explained</h1>
    <p style="position:relative;padding:0 15mm">More stars mean more energy savings.</p>`)}
  </body></html>`;

  // Second catalogue: repeats AF-1200 with an extra spec and a new photo, and prints
  // two different models under the same name (exercises merge + name collisions).
  const fanA2 = await solid(600, 600, [120, 70, 30], 'AF-1200 side');
  const hurricane1 = await solid(600, 600, [30, 90, 140], 'HC-1200');
  const hurricane2 = await solid(600, 600, [30, 120, 90], 'HC-1400');
  const html2 = `<!doctype html><html><head><style>
    @page { size: A4; margin: 0 }
    body { margin: 0; font-family: Arial, sans-serif; }
    .page { width: 210mm; height: 297mm; position: relative; page-break-after: always; overflow: hidden; }
    h1 { font-size: 30px; margin: 0; padding: 25mm 15mm 5mm; }
    .prod { position: absolute; left: 15mm; width: 180mm; height: 75mm; }
    .prod img { position: absolute; left: 0; top: 0; width: 60mm; }
    .prod .txt { position: absolute; left: 70mm; top: 0; font-size: 13px; line-height: 1.5; }
    .prod h2 { font-size: 20px; margin: 0 0 4px; }
  </style></head><body>
  ${page(`<h1>Ceiling Fans</h1>
    <div class="prod" style="top:40mm"><img src="${fanA2}"><div class="txt">
      <h2>Aerowind Breeze Plus</h2>Model No: AF-1200<br>No. of Blades: 3<br>MRP: ₹ 3,490
    </div></div>
    <div class="prod" style="top:120mm"><img src="${hurricane1}"><div class="txt">
      <h2>Aerowind Hurricane</h2>Model No: HC-1200<br>Sweep: 1200 mm<br>Price: ₹ 2,799
    </div></div>
    <div class="prod" style="top:200mm"><img src="${hurricane2}"><div class="txt">
      <h2>Aerowind Hurricane</h2>Model No: HC-1400<br>Sweep: 1400 mm<br>Price: ₹ 2,999
    </div></div>`)}
  </body></html>`;

  const browser = await puppeteer.launch({ headless: true });
  try {
    for (const [name, content] of [['aerowind-sample-catalogue.pdf', html], ['aerowind-sample-catalogue-2.pdf', html2]]) {
      const tab = await browser.newPage();
      await tab.setContent(content, { waitUntil: 'load' });
      const file = path.join(outDir, name);
      await tab.pdf({ path: file, format: 'A4', printBackground: true });
      console.log(`Wrote ${file}`);
    }
  } finally {
    await browser.close();
  }
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
