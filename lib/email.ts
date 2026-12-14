import { Resend } from "resend";

export interface EmailAttachment {
  filename: string;
  content: Buffer;
}

export interface TransactionalEmailProvider {
  send(input: {
    to: string;
    subject: string;
    html: string;
    text: string;
    idempotencyKey?: string;
    attachments?: EmailAttachment[];
  }): Promise<{ id: string }>;
}

class ResendProvider implements TransactionalEmailProvider {
  private client: Resend;

  constructor() {
    this.client = new Resend(process.env.RESEND_API_KEY);
  }

  async send(input: {
    to: string;
    subject: string;
    html: string;
    text: string;
    idempotencyKey?: string;
    attachments?: EmailAttachment[];
  }) {
    const from = process.env.EMAIL_FROM ?? "Dear Later <letters@letters.example>";
    const { idempotencyKey, ...message } = input;
    const result = await this.client.emails.send(
      { from, ...message },
      idempotencyKey ? { idempotencyKey } : undefined,
    );
    if (result.error) throw new Error(result.error.message);
    return { id: result.data?.id ?? "" };
  }
}

export function emailProvider(): TransactionalEmailProvider {
  if (!process.env.RESEND_API_KEY) {
    return {
      async send(input) {
        console.log("Email preview", {
          to: input.to,
          subject: input.subject,
        });
        return { id: `preview-${Date.now()}` };
      },
    };
  }
  return new ResendProvider();
}
