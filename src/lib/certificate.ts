import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";

export interface CertificateData {
  certificateNumber: string;
  firstName: string;
  lastName: string;
  studentNumber: string;
  formationTitle: string;
  formationDuration: string;
  startDate?: string | null;
  issueDate: Date;
  verifyUrl: string;
  instituteName: string;
  instituteLocation: string;
}

function formatDateFr(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return String(d);
  return date.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" });
}

export async function generateCertificatePdf(data: CertificateData): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  // A4 landscape
  const page = pdf.addPage([842, 595]);
  const { width, height } = page.getSize();

  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdf.embedFont(StandardFonts.Helvetica);
  const fontItalic = await pdf.embedFont(StandardFonts.HelveticaOblique);

  const navy = rgb(0.027, 0.086, 0.239); // #07163d
  const primary = rgb(0.059, 0.298, 0.541); // #0f4c8a
  const cyan = rgb(0.078, 0.639, 0.78); // #14a3c7
  const gray = rgb(0.373, 0.435, 0.506); // #5f6f81

  // Background + border
  page.drawRectangle({ x: 0, y: 0, width, height, color: rgb(1, 1, 1) });
  page.drawRectangle({
    x: 18, y: 18, width: width - 36, height: height - 36,
    borderColor: navy, borderWidth: 3,
  });
  page.drawRectangle({
    x: 24, y: 24, width: width - 48, height: height - 48,
    borderColor: cyan, borderWidth: 1,
  });
  // Top accent bar
  page.drawRectangle({ x: 24, y: height - 40, width: width - 48, height: 10, color: cyan });

  // Institute name
  const instituteSize = 22;
  page.drawText(data.instituteName, {
    x: width / 2 - fontBold.widthOfTextAtSize(data.instituteName, instituteSize) / 2,
    y: height - 90,
    size: instituteSize,
    font: fontBold,
    color: navy,
  });
  page.drawText(data.instituteLocation, {
    x: width / 2 - fontRegular.widthOfTextAtSize(data.instituteLocation, 11) / 2,
    y: height - 110,
    size: 11,
    font: fontRegular,
    color: gray,
  });

  // Title
  const title = "CERTIFICAT PROFESSIONNEL DE COMPÉTENCES";
  page.drawText(title, {
    x: width / 2 - fontBold.widthOfTextAtSize(title, 24) / 2,
    y: height - 165,
    size: 24,
    font: fontBold,
    color: primary,
  });

  // "Décerné à"
  const awardedTo = "Le présent certificat est décerné à";
  page.drawText(awardedTo, {
    x: width / 2 - fontItalic.widthOfTextAtSize(awardedTo, 13) / 2,
    y: height - 210,
    size: 13,
    font: fontItalic,
    color: gray,
  });

  // Student name
  const fullName = `${data.firstName} ${data.lastName}`.toUpperCase();
  const nameSize = fullName.length > 34 ? 30 : 38;
  page.drawText(fullName, {
    x: width / 2 - fontBold.widthOfTextAtSize(fullName, nameSize) / 2,
    y: height - 265,
    size: nameSize,
    font: fontBold,
    color: navy,
  });

  // Line under the name
  page.drawRectangle({
    x: width / 2 - 200, y: height - 285, width: 400, height: 2, color: cyan,
  });

  // Formation sentence
  const intro = "pour avoir suivi avec succès la formation";
  page.drawText(intro, {
    x: width / 2 - fontRegular.widthOfTextAtSize(intro, 13) / 2,
    y: height - 315,
    size: 13,
    font: fontRegular,
    color: gray,
  });

  const formationTitle = data.formationTitle;
  const formationSize = formationTitle.length > 46 ? 19 : 23;
  page.drawText(formationTitle, {
    x: width / 2 - fontBold.widthOfTextAtSize(formationTitle, formationSize) / 2,
    y: height - 350,
    size: formationSize,
    font: fontBold,
    color: primary,
  });

  // Duration + dates
  const meta = `Durée : ${data.formationDuration}   •   Début : ${formatDateFr(data.startDate)}   •   Délivré le : ${formatDateFr(data.issueDate)}`;
  page.drawText(meta, {
    x: width / 2 - fontRegular.widthOfTextAtSize(meta, 11) / 2,
    y: height - 385,
    size: 11,
    font: fontRegular,
    color: gray,
  });

  // QR code (verification)
  const qrDataUrl = await QRCode.toDataURL(data.verifyUrl, { margin: 1, width: 220 });
  const qrImage = await pdf.embedPng(qrDataUrl);
  const qrSize = 88;
  page.drawImage(qrImage, { x: 60, y: 70, width: qrSize, height: qrSize });
  const qrLabel = "Vérification";
  page.drawText(qrLabel, {
    x: 60 + qrSize / 2 - fontRegular.widthOfTextAtSize(qrLabel, 9) / 2,
    y: 58,
    size: 9,
    font: fontRegular,
    color: gray,
  });

  // Certificate number
  page.drawText(`N° ${data.certificateNumber}`, {
    x: 60, y: 45, size: 10, font: fontBold, color: navy,
  });

  // Signature block
  const signature = "La Direction de FuturCraft Institut";
  page.drawText(signature, {
    x: width - 60 - fontRegular.widthOfTextAtSize(signature, 11),
    y: 95, size: 11, font: fontRegular, color: navy,
  });
  page.drawRectangle({
    x: width - 60 - 180, y: 88, width: 180, height: 1, color: gray,
  });
  page.drawText(data.studentNumber, {
    x: width - 60 - fontRegular.widthOfTextAtSize(data.studentNumber, 9),
    y: 70, size: 9, font: fontRegular, color: gray,
  });

  // Footer note
  const footer = `Ce certificat est vérifiable en ligne : ${data.verifyUrl}`;
  page.drawText(footer, {
    x: width / 2 - fontRegular.widthOfTextAtSize(footer, 9) / 2,
    y: 40,
    size: 9,
    font: fontRegular,
    color: gray,
  });

  return pdf.save();
}

export function buildCertificateNumber(studentId: number, date: Date = new Date()): string {
  return `CERT-${date.getFullYear()}-${String(studentId).padStart(4, "0")}`;
}
