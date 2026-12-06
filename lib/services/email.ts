import { Resend } from "resend";

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface EmailService {
  send(message: EmailMessage): Promise<void>;
}

class ResendEmailService implements EmailService {
  constructor(
    private readonly client: Resend,
    private readonly from: string,
  ) {}

  async send(message: EmailMessage): Promise<void> {
    const { error } = await this.client.emails.send({
      from: this.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });
    if (error) {
      throw new Error(`Resend no pudo enviar el email: ${error.message}`);
    }
  }
}

/** Solo para desarrollo y tests: escribe el contenido en la consola del servidor. */
class DevEmailService implements EmailService {
  async send(message: EmailMessage): Promise<void> {
    console.info(
      [
        "──── Email (transporte de desarrollo, no se envía) ────",
        `Para: ${message.to}`,
        `Asunto: ${message.subject}`,
        message.text,
        "───────────────────────────────────────────────────────",
      ].join("\n"),
    );
  }
}

let service: EmailService | undefined;

export function getEmailService(): EmailService {
  if (service) return service;

  const apiKey = process.env.RESEND_API_KEY;
  if (apiKey) {
    const from = process.env.EMAIL_FROM;
    if (!from) {
      throw new Error("EMAIL_FROM no está definida.");
    }
    service = new ResendEmailService(new Resend(apiKey), from);
  } else if (process.env.NODE_ENV === "production") {
    throw new Error("RESEND_API_KEY no está definida.");
  } else {
    service = new DevEmailService();
  }
  return service;
}
