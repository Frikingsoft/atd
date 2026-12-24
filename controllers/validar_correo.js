import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

const escapeHtml = (str = '') =>
    String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

export const sendVerificationEmail = async ({ to, nombre, token }) => {
    const verificationUrl =
        `${process.env.FRONTEND_URL}/verificar-email?token=${encodeURIComponent(token)}`;

    const safeName = escapeHtml(nombre);

    const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>Hola ${safeName},</h2>
      <p>Gracias por registrarte en ATD. Para activar tu cuenta, hacé clic en el siguiente botón:</p>
      <p style="text-align: center; margin: 30px 0;">
        <a href="${verificationUrl}"
           style="background:#2563eb; color:#fff; padding:12px 24px; border-radius:6px; text-decoration:none;">
          Verificar mi correo
        </a>
      </p>
      <p>Si el botón no funciona, copiá y pegá este enlace:</p>
      <p style="word-break: break-all; color:#2563eb;">${verificationUrl}</p>
      <p>Este enlace expira en ${process.env.EMAIL_VERIFICATION_EXPIRES_HOURS || 24} horas.</p>
      <p>Si no solicitaste esta cuenta, podés ignorar este correo.</p>
      <hr style="border:none; border-top:1px solid #eee; margin:30px 0;" />
      <p style="color:#888; font-size:12px;">Equipo ATD</p>
    </div>`;

    const text = `Hola ${nombre},\n\nVerificá tu correo en: ${verificationUrl}\n\nEste enlace expira en ${process.env.EMAIL_VERIFICATION_EXPIRES_HOURS || 24} horas.`;

    return transporter.sendMail({
        from: process.env.EMAIL_FROM,
        to,
        subject: 'Verificá tu correo electrónico - ATD',
        text,
        html
    });
};