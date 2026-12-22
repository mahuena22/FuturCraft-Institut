// Email helper — Resend via REST, fallback console log si aucune clé API.
// Config par variables d'environnement (dans .env.local) :
//   RESEND_API_KEY  : clé API Resend (si absente, les emails sont seulement loggés)
//   EMAIL_FROM      : expéditeur, ex "FuturCraft Institut <no-reply@futurcraft.bj>"
//   INTERNAL_EMAIL  : boîte de réception de l'équipe (alertes internes)

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const DEFAULT_FROM =
  process.env.EMAIL_FROM || "FuturCraft Institut <no-reply@futurcraft.bj>";
export const INTERNAL_EMAIL = process.env.INTERNAL_EMAIL || "contact@futurcraft.bj";
import { getAdminName } from "@/lib/auth";

export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
}) {
  if (!RESEND_API_KEY) {
    console.log("[email:mode-demo] →", opts.to, "|", opts.subject);
    return { skipped: true, subject: opts.subject };
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: DEFAULT_FROM,
      to: [opts.to],
      subject: opts.subject,
      html: opts.html,
    }),
  });
  if (!res.ok) {
    throw new Error(`Resend HTTP ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

function layout(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="fr">
  <body style="margin:0;padding:0;background:#f4f7fb;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;">
    <div style="max-width:560px;margin:24px auto;background:#ffffff;border:1px solid #dbe4ef;border-radius:16px;overflow:hidden;">
      <div style="background:#051269;padding:20px 28px;">
        <div style="color:#ffffff;font-size:18px;font-weight:800;letter-spacing:0.5px;">FuturCraft Institut</div>
      </div>
      <div style="padding:28px;">
        <h1 style="margin:0 0 12px;font-size:20px;color:#06122f;">${title}</h1>
        <div style="color:#334155;font-size:14px;line-height:1.7;">${body}</div>
        <div style="margin-top:24px;padding-top:16px;border-top:1px solid #dbe4ef;color:#64748b;font-size:12px;">
          FuturCraft Institut — Cotonou, Bénin · formations numériques et d'avenir.
        </div>
      </div>
    </div>
  </body>
</html>`;
}

function field(name: string, value: string): string {
  return `<tr><td style="padding:6px 10px;width:40%;font-weight:700;color:#06122f;vertical-align:top;">${name}</td><td style="padding:6px 10px;color:#475569;">${value}</td></tr>`;
}

export async function sendInscriptionEmails(params: {
  studentNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  formationTitle: string;
  totalAmount: number;
  phone: string;
}) {
  const money = `${params.totalAmount.toLocaleString("fr-FR")} FCFA`;

  // Confirmation adressée à l'étudiant
  const studentHtml = layout(
    "Votre préinscription est enregistrée ✅",
    `<p>Bonjour <strong>${params.firstName} ${params.lastName}</strong>,</p>
     <p>Votre préinscription à la formation <strong>${params.formationTitle}</strong> est bien reçue.</p>
     <table style="width:100%;border-collapse:collapse;margin:16px 0;border:1px solid #dbe4ef;border-radius:12px;">${field("N° matricule", params.studentNumber)}${field("Formation", params.formationTitle)}${field("Frais totaux", money)}${field("Contact", params.phone)}</table>
     <p style="background:#f4f7fb;border:1px solid #cfe0f0;border-radius:12px;padding:12px 16px;"><strong>⏳ Validation en attente :</strong> votre dossier sera vérifié par l'administration (${getAdminName()}). Vous recevrez une notification dès que votre compte sera activé.</p>
     <p>Une fois validé, connectez-vous à votre <a href="https://futurcraft.bj/espace-etudiant" style="color:#125195;font-weight:700;">espace étudiant</a> avec votre matricule et votre téléphone pour régler vos frais en ligne (MTN MoMo / Moov Money) ou au guichet.</p>`
  );

  // Alerte interne à l'équipe
  const teamHtml = layout(
    "Nouvelle préinscription reçue — à valider",
    `<p>Une nouvelle préinscription vient d'être enregistrée et attend votre validation :</p>
     <table style="width:100%;border-collapse:collapse;margin:16px 0;border:1px solid #dbe4ef;border-radius:12px;">${field("Matricule", params.studentNumber)}${field("Étudiant", `${params.firstName} ${params.lastName}`)}${field("Formation", params.formationTitle)}${field("Total à percevoir", money)}${field("Téléphone", params.phone)}${field("Email", params.email)}</table>
     <p>Connectez-vous à la console d'administration pour valider ou rejeter ce dossier. Le compte ne sera actif et visible sur la page Entreprises qu'après validation.</p>`
  );

  if (params.email) {
    void sendEmail({ to: params.email, subject: "Préinscription confirmée — FuturCraft Institut", html: studentHtml }).catch((e) =>
      console.error("[email] échec confirmation étudiant:", e)
    );
  }
  void sendEmail({ to: INTERNAL_EMAIL, subject: "[FuturCraft] Nouvelle préinscription — " + params.studentNumber, html: teamHtml }).catch((e) =>
    console.error("[email] échec alerte interne:", e)
  );
}

export async function sendValidationEmail(params: {
  studentNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  formationTitle?: string;
  status: "validate" | "reject";
  note?: string;
}) {
  const isValidated = params.status === "validate";
  const html = layout(
    isValidated ? "Compte activé 🎉" : "Dossier non retenu",
    isValidated
      ? `<p>Bonjour <strong>${params.firstName} ${params.lastName}</strong>,</p>
         <p>Félicitations ! Votre dossier de candidature a été <strong>validé</strong> par l'administration (${getAdminName()}).</p>
         <table style="width:100%;border-collapse:collapse;margin:16px 0;border:1px solid #dbe4ef;border-radius:12px;">${field("N° matricule", params.studentNumber)}${params.formationTitle ? field("Formation", params.formationTitle) : ""}</table>
         <p style="background:#f0f7ff;border:1px solid #cfe0f0;border-radius:12px;padding:12px 16px;"><strong>✅ Compte actif :</strong> votre profil est désormais visible par les recruteurs sur notre <a href="https://futurcraft.bj/entreprises" style="color:#125195;font-weight:700;">page Entreprises</a>.</p>
         ${params.note ? `<p><em>Note de l'administration : ${params.note.replace(/[\n]/g, "<br/>")}</em></p>` : ""}
         <p>Connectez-vous à votre <a href="https://futurcraft.bj/espace-etudiant" style="color:#125195;font-weight:700;">espace étudiant</a> pour finaliser vos frais d'inscription, déposer votre photo de profil et votre CV.</p>`
      : `<p>Bonjour <strong>${params.firstName} ${params.lastName}</strong>,</p>
         <p>Après examen de votre dossier (matricule ${params.studentNumber}), l'administration de FuturCraft Institut n'a pas retenu votre candidature à ce stade.</p>
         ${params.note ? `<p style="background:#fff5f5;border:1px solid #f1caca;border-radius:12px;padding:12px 16px;"><strong>Motif :</strong> ${params.note.replace(/[\n]/g, "<br/>")}</p>` : ""}
         <p>Vous pouvez déposer une nouvelle demande, ou nous contacter pour toute question : <a href="mailto:contact@futurcraft.bj" style="color:#125195;font-weight:700;">contact@futurcraft.bj</a>.</p>`
  );
  if (params.email) {
    void sendEmail({
      to: params.email,
      subject: isValidated ? "Compte activé — FuturCraft Institut 🎉" : "Nouvelle concernant votre dossier — FuturCraft Institut",
      html,
    }).catch((e) => console.error("[email] échec validation étudiant:", e));
  }
}

export async function sendAdminDocumentUploadEmail(params: {
  firstName: string;
  lastName: string;
  studentNumber: string;
  kind: "avatar" | "cv";
  url: string;
}) {
  const kindLabel = params.kind === "avatar" ? "photo de profil" : "Curriculum Vitae (PDF)";
  const html = layout(
    "Nouveau document étudiant",
    `<p>💼 <strong>${params.firstName} ${params.lastName}</strong> (matricule ${params.studentNumber}) vient de déposer sa <strong>${kindLabel}</strong> dans son espace étudiant.</p>
     <p><a href="https://futurcraft.bj${params.url}" style="color:#125195;font-weight:700;">Consulter le document →</a></p>
     <p><em>Sa fiche est désormais complète et plus attractive pour les recruteurs sur la page Entreprises.</em></p>`
  );
  void sendEmail({
    to: INTERNAL_EMAIL,
    subject: `[FuturCraft] Document déposé — ${params.firstName} ${params.lastName} (${kindLabel})`,
    html,
  }).catch((e) => console.error("[email] échec alerte document étudiant:", e));
}

export async function sendAdminProjectSubmittedEmail(params: {
  firstName: string;
  lastName: string;
  studentNumber: string;
  title: string;
}) {
  const html = layout(
    "Nouveau projet étudiant à valider",
    `<p>📁 <strong>${params.firstName} ${params.lastName}</strong> (matricule ${params.studentNumber}) a soumis le projet <strong>« ${params.title} »</strong> depuis son espace étudiant.</p>
     <p>Connectez-vous à la console d'administration, onglet <strong>Projets étudiants</strong>, pour le valider et le publier sur la galerie publique.</p>`
  );
  void sendEmail({
    to: INTERNAL_EMAIL,
    subject: `[FuturCraft] Projet à valider — ${params.title}`,
    html,
  }).catch((e) => console.error("[email] échec alerte projet étudiant:", e));
}

export async function sendPartnershipEmail(params: {
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  partnershipType: string;
  message?: string;
}) {
  const html = layout(
    "Nouvelle demande de partenariat",
    `<p>Une entreprise souhaite collaborer avec FuturCraft :</p>
     <table style="width:100%;border-collapse:collapse;margin:16px 0;border:1px solid #dbe4ef;border-radius:12px;">${field("Entreprise", params.companyName)}${field("Contact", params.contactName)}${field("Email", params.email)}${field("Téléphone", params.phone)}${field("Type", params.partnershipType)}</table>
     ${params.message ? `<p><em>Message : ${params.message.replace(/\n/g, "<br/>")}</em></p>` : ""}`
  );
  void sendEmail({ to: INTERNAL_EMAIL, subject: `[FuturCraft] Partenariat — ${params.companyName}`, html }).catch((e) =>
    console.error("[email] échec alerte partenariat:", e)
  );
}

export async function sendScholarshipDeclaredEmail(params: {
  firstName: string;
  lastName: string;
  studentNumber: string;
  scholarshipType: string;
  scholarshipProvider?: string;
  hasJustification: boolean;
}) {
  const providerLine = params.scholarshipProvider
    ? `<li><strong>Organisme :</strong> ${params.scholarshipProvider}</li>`
    : "";
  const html = layout(
    "Nouvelle déclaration de bourse",
    `<p>🎓 <strong>${params.firstName} ${params.lastName}</strong> (matricule ${params.studentNumber}) a déclaré une bourse :</p>
     <ul>
       <li><strong>Type :</strong> ${params.scholarshipType}</li>
       ${providerLine}
       <li><strong>Justificatif :</strong> ${params.hasJustification ? "fourni (à consulter dans l'admin)" : "non fourni"}</li>
     </ul>
     <p><a href="https://futurcraft.bj/admin" style="color:#125195;font-weight:700;">Confirmer la bourse dans l'administration →</a></p>
     <p><em>À la confirmation, l'échéancier et le solde restant de l'étudiant seront recalculés automatiquement.</em></p>`
  );
  void sendEmail({
    to: INTERNAL_EMAIL,
    subject: `[FuturCraft] Bourse déclarée — ${params.firstName} ${params.lastName}`,
    html,
  }).catch((e) => console.error("[email] échec alerte bourse:", e));
}

export async function sendScholarshipValidatedEmail(params: {
  firstName: string;
  lastName: string;
  email: string;
  studentNumber: string;
  percent: number;
  amountCovered: number;
  newRemaining: number;
  refused?: boolean;
  note?: string;
}) {
  const refused = Boolean(params.refused);
  const html = layout(
    refused ? "Déclaration de bourse non retenue" : "Votre bourse a été validée",
    refused
      ? `<p>Bonjour ${params.firstName},</p>
         <p>Votre déclaration de bourse n'a pas été retenue${params.note ? ` — Motif : ${params.note}` : ""}.</p>
         <p>Contactez l'administration pour plus d'informations.</p>`
      : `<p>Bonjour ${params.firstName},</p>
         <p>Bonne nouvelle ! Votre bourse <strong>Bourse Pour Elles</strong> a été validée par l'administration.</p>
         <ul>
           <li><strong>Montant à payer :</strong> 100 000 FCFA au total, quelle que soit la formation</li>
           <li><strong>Montant couvert par la bourse :</strong> ${params.amountCovered.toLocaleString("fr-FR")} FCFA</li>
           <li><strong>Nouveau solde à payer :</strong> ${params.newRemaining.toLocaleString("fr-FR")} FCFA</li>
         </ul>
         <p>Votre échéancier de paiement a été mis à jour automatiquement dans votre espace étudiant.</p>`
  );
  void sendEmail({
    to: params.email,
    subject: refused
      ? `[FuturCraft] Votre déclaration de bourse — ${params.studentNumber}`
      : `[FuturCraft] Bourse Pour Elles validée — ${params.studentNumber}`,
    html,
  }).catch((e) => console.error("[email] échec email bourse étudiant:", e));
}