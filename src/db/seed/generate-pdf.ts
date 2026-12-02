import fs from "fs/promises";
import path from "path";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export type GeneratedPdfInfo = {
  fileUrl: string;
  fileName: string;
  fileSizeBytes: number;
  pageCount: number;
};

export async function generateCompanyProfilePdf(): Promise<GeneratedPdfInfo> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle("Access Indonesia - Company Profile v1.0");
  pdfDoc.setAuthor("Access Indonesia");
  pdfDoc.setSubject("Corporate Capabilities, Services, and Production Profile");
  pdfDoc.setCreator("Access Indonesia CMS");

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);

  // Embed official brand logos if present in public/brand/
  let logoWh: Awaited<ReturnType<typeof pdfDoc.embedPng>> | null = null;
  let logoFc: Awaited<ReturnType<typeof pdfDoc.embedPng>> | null = null;
  try {
    const whBytes = await fs.readFile(path.join(process.cwd(), "public", "brand", "logo-wh.png"));
    logoWh = await pdfDoc.embedPng(whBytes);
  } catch {
    // fallback to text header
  }
  try {
    const fcBytes = await fs.readFile(path.join(process.cwd(), "public", "brand", "logo-fc.png"));
    logoFc = await pdfDoc.embedPng(fcBytes);
  } catch {
    // fallback to text header
  }

  // Official Access Indonesia Brand Guideline Colors
  const accessNavy = rgb(0, 58 / 255, 116 / 255); // #003A74
  const accessRed = rgb(236 / 255, 28 / 255, 36 / 255); // #EC1C24
  const canvas = rgb(0.96, 0.957, 0.941); // #F5F4F0
  const carbon = rgb(0.082, 0.082, 0.082); // #151515
  const graphite = rgb(0.384, 0.384, 0.384); // #626262
  const border = rgb(0.867, 0.859, 0.835); // #DDDBD5

  // Page 1: Official Cover
  const page1 = pdfDoc.addPage([595.28, 841.89]); // A4
  page1.drawRectangle({ x: 0, y: 0, width: 595.28, height: 841.89, color: accessNavy });
  page1.drawRectangle({ x: 0, y: 0, width: 12, height: 841.89, color: accessRed });

  if (logoWh) {
    const dims = logoWh.scale(0.68);
    page1.drawImage(logoWh, {
      x: 52,
      y: 730,
      width: dims.width,
      height: dims.height,
    });
  } else {
    page1.drawText("ACCESS INDONESIA", {
      x: 52,
      y: 745,
      size: 16,
      font: fontBold,
      color: canvas,
    });
  }

  page1.drawText("COMPANY PROFILE", {
    x: 52,
    y: 500,
    size: 42,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  page1.drawText("Event Production, MICE, Creative & Digital Solutions", {
    x: 52,
    y: 464,
    size: 15,
    font: fontRegular,
    color: rgb(0.84, 0.88, 0.93),
  });

  page1.drawRectangle({ x: 52, y: 432, width: 491, height: 1, color: rgb(0.22, 0.42, 0.62) });

  page1.drawText("Version 1.0  |  Bilingual Edition (ID / EN)", {
    x: 52,
    y: 400,
    size: 11,
    font: fontRegular,
    color: rgb(0.84, 0.88, 0.93),
  });

  page1.drawText(
    "DRAFT VERIFICATION EDITION: Final legal numbers, verified street addresses, and",
    {
      x: 52,
      y: 116,
      size: 9.5,
      font: fontRegular,
      color: rgb(0.75, 0.82, 0.9),
    },
  );
  page1.drawText(
    "approved client portfolios are managed via the Access Indonesia CMS.",
    {
      x: 52,
      y: 101,
      size: 9.5,
      font: fontRegular,
      color: rgb(0.75, 0.82, 0.9),
    },
  );

  // Page 2: Seven Core Capabilities
  const page2 = pdfDoc.addPage([595.28, 841.89]);
  page2.drawRectangle({ x: 0, y: 0, width: 595.28, height: 841.89, color: canvas });
  if (logoFc) {
    const dims = logoFc.scale(0.36);
    page2.drawImage(logoFc, { x: 48, y: 786, width: dims.width, height: dims.height });
  }
  page2.drawText("CORE CAPABILITIES", {
    x: 446,
    y: 796,
    size: 9,
    font: fontBold,
    color: accessNavy,
  });
  page2.drawRectangle({ x: 48, y: 774, width: 499, height: 1, color: border });

  page2.drawText("Seven Integrated Practice Areas", {
    x: 48,
    y: 726,
    size: 25,
    font: fontBold,
    color: accessNavy,
  });

  const serviceLines = [
    ["01  MICE", "Meetings, incentives, conferences, and exhibitions for government and enterprise delegations."],
    ["02  Music Concert", "Large-scale live concert staging, crowd engineering, and acoustic production."],
    ["03  Event Production", "End-to-end technical direction, rigging, lighting, audio, and show calling."],
    ["04  Brand Activation", "Physical pavilions, product launches, and participatory audience installations."],
    ["05  Marketing Communication", "Integrated campaign creative, event identity, and audience communication systems."],
    ["06  Design & Multimedia", "Spatial stage design, motion graphics, LED screen direction, and live broadcast visuals."],
    ["07  Digital Registration System", "End-to-end guest accreditation, QR check-in kiosks, and real-time attendance reporting."],
  ];

  let y = 674;
  for (const [title, desc] of serviceLines) {
    page2.drawRectangle({ x: 48, y: y + 14, width: 499, height: 0.8, color: border });
    page2.drawText(title, { x: 48, y: y - 8, size: 13, font: fontBold, color: carbon });
    page2.drawText(desc, { x: 48, y: y - 26, size: 10, font: fontRegular, color: graphite });
    y -= 78;
  }

  // Page 3: Operational Presence & Contact
  const page3 = pdfDoc.addPage([595.28, 841.89]);
  page3.drawRectangle({ x: 0, y: 0, width: 595.28, height: 841.89, color: canvas });
  if (logoFc) {
    const dims = logoFc.scale(0.36);
    page3.drawImage(logoFc, { x: 48, y: 786, width: dims.width, height: dims.height });
  }
  page3.drawText("OPERATIONAL PRESENCE", {
    x: 422,
    y: 796,
    size: 9,
    font: fontBold,
    color: accessNavy,
  });
  page3.drawRectangle({ x: 48, y: 774, width: 499, height: 1, color: border });

  page3.drawText("People, Ideas, Technology.", {
    x: 48,
    y: 726,
    size: 25,
    font: fontBold,
    color: accessNavy,
  });

  page3.drawText(
    "Operating across Surabaya and Jakarta to serve national government summits, corporate",
    { x: 48, y: 686, size: 11, font: fontRegular, color: graphite },
  );
  page3.drawText(
    "conferences, brand launches, and live music productions across Indonesia.",
    { x: 48, y: 670, size: 11, font: fontRegular, color: graphite },
  );

  page3.drawRectangle({ x: 48, y: 612, width: 236, height: 2, color: accessRed });
  page3.drawText("SURABAYA OFFICE", { x: 48, y: 588, size: 11, font: fontBold, color: accessNavy });
  page3.drawText("Surabaya, East Java, Indonesia", { x: 48, y: 568, size: 10, font: fontRegular, color: graphite });
  page3.drawText("Full street address & phone verified", { x: 48, y: 552, size: 9.5, font: fontRegular, color: graphite });
  page3.drawText("in CMS Site Settings.", { x: 48, y: 538, size: 9.5, font: fontRegular, color: graphite });

  page3.drawRectangle({ x: 311, y: 612, width: 236, height: 2, color: accessRed });
  page3.drawText("JAKARTA OFFICE", { x: 311, y: 588, size: 11, font: fontBold, color: accessNavy });
  page3.drawText("Jakarta, DKI Jakarta, Indonesia", { x: 311, y: 568, size: 10, font: fontRegular, color: graphite });
  page3.drawText("Full street address & phone verified", { x: 311, y: 552, size: 9.5, font: fontRegular, color: graphite });
  page3.drawText("in CMS Site Settings.", { x: 311, y: 538, size: 9.5, font: fontRegular, color: graphite });

  page3.drawText("RFP & Consultation Portal: /contact", {
    x: 48,
    y: 120,
    size: 11,
    font: fontBold,
    color: accessRed,
  });

  const pdfBytes = await pdfDoc.save();
  const fileName = "access-indonesia-company-profile-v1.0.pdf";
  const outputDir = path.join(process.cwd(), "public", "documents");
  await fs.mkdir(outputDir, { recursive: true });
  const outputPath = path.join(outputDir, fileName);
  await fs.writeFile(outputPath, pdfBytes);

  return {
    fileUrl: `/documents/${fileName}`,
    fileName,
    fileSizeBytes: pdfBytes.byteLength,
    pageCount: pdfDoc.getPageCount(),
  };
}
