/**
 * Ticket Confirmation Email - HTML Template
 * Generates a polished, inline-CSS email for ticket issuance
 */

export interface TicketEmailData {
  holderName: string;
  eventName: string;
  eventDate: string;
  eventTime: string;
  venueName: string;
  ticketNumber: string;
  uniqueCode: string;
  ticketType: string;
  qrImageCid: string;       // Content-ID for inline QR image
  badgeImageCid?: string;    // Content-ID for inline badge image
}

export function generateTicketEmailHtml(data: TicketEmailData): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Your Ticket for ${data.eventName}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f6f9;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f6f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
          
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#6366f1 0%,#8b5cf6 50%,#a855f7 100%);padding:40px 32px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:24px;font-weight:700;letter-spacing:-0.5px;">🎫 Ticket Confirmed!</h1>
              <p style="margin:8px 0 0;color:rgba(255,255,255,0.9);font-size:14px;">Your ticket for <strong>${data.eventName}</strong> is ready</p>
            </td>
          </tr>

          <!-- Greeting -->
          <tr>
            <td style="padding:32px 32px 16px;">
              <p style="margin:0;color:#1e293b;font-size:16px;line-height:1.6;">
                Hi <strong>${data.holderName}</strong>,
              </p>
              <p style="margin:12px 0 0;color:#475569;font-size:14px;line-height:1.6;">
                Your ticket has been successfully booked. Below are your ticket details. Please keep this email safe — you'll need your QR code for check-in.
              </p>
            </td>
          </tr>

          <!-- Ticket Details Card -->
          <tr>
            <td style="padding:16px 32px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
                <tr>
                  <td style="padding:24px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td width="50%" style="padding:8px 0;vertical-align:top;">
                          <p style="margin:0;color:#94a3b8;font-size:11px;text-transform:uppercase;letter-spacing:1px;font-weight:600;">Event</p>
                          <p style="margin:4px 0 0;color:#1e293b;font-size:14px;font-weight:600;">${data.eventName}</p>
                        </td>
                        <td width="50%" style="padding:8px 0;vertical-align:top;">
                          <p style="margin:0;color:#94a3b8;font-size:11px;text-transform:uppercase;letter-spacing:1px;font-weight:600;">Ticket Type</p>
                          <p style="margin:4px 0 0;color:#1e293b;font-size:14px;font-weight:600;">${data.ticketType}</p>
                        </td>
                      </tr>
                      <tr>
                        <td width="50%" style="padding:8px 0;vertical-align:top;">
                          <p style="margin:0;color:#94a3b8;font-size:11px;text-transform:uppercase;letter-spacing:1px;font-weight:600;">Date</p>
                          <p style="margin:4px 0 0;color:#1e293b;font-size:14px;font-weight:600;">${data.eventDate}</p>
                        </td>
                        <td width="50%" style="padding:8px 0;vertical-align:top;">
                          <p style="margin:0;color:#94a3b8;font-size:11px;text-transform:uppercase;letter-spacing:1px;font-weight:600;">Time</p>
                          <p style="margin:4px 0 0;color:#1e293b;font-size:14px;font-weight:600;">${data.eventTime}</p>
                        </td>
                      </tr>
                      <tr>
                        <td width="50%" style="padding:8px 0;vertical-align:top;">
                          <p style="margin:0;color:#94a3b8;font-size:11px;text-transform:uppercase;letter-spacing:1px;font-weight:600;">Venue</p>
                          <p style="margin:4px 0 0;color:#1e293b;font-size:14px;font-weight:600;">${data.venueName}</p>
                        </td>
                        <td width="50%" style="padding:8px 0;vertical-align:top;">
                          <p style="margin:0;color:#94a3b8;font-size:11px;text-transform:uppercase;letter-spacing:1px;font-weight:600;">Attendee</p>
                          <p style="margin:4px 0 0;color:#1e293b;font-size:14px;font-weight:600;">${data.holderName}</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Ticket Number + Code -->
          <tr>
            <td style="padding:8px 32px 16px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="50%" style="padding-right:8px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;">
                      <tr>
                        <td style="padding:16px;text-align:center;">
                          <p style="margin:0;color:#16a34a;font-size:11px;text-transform:uppercase;letter-spacing:1px;font-weight:600;">Ticket Number</p>
                          <p style="margin:6px 0 0;color:#15803d;font-size:16px;font-weight:700;font-family:monospace;">${data.ticketNumber}</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td width="50%" style="padding-left:8px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;">
                      <tr>
                        <td style="padding:16px;text-align:center;">
                          <p style="margin:0;color:#2563eb;font-size:11px;text-transform:uppercase;letter-spacing:1px;font-weight:600;">Check-in Code</p>
                          <p style="margin:6px 0 0;color:#1d4ed8;font-size:16px;font-weight:700;font-family:monospace;">${data.uniqueCode}</p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- QR Code -->
          <tr>
            <td style="padding:16px 32px;text-align:center;">
              <p style="margin:0 0 12px;color:#64748b;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:1px;">Scan for Check-in</p>
              <img src="cid:${data.qrImageCid}" alt="QR Code" width="200" height="200" style="border:1px solid #e2e8f0;border-radius:8px;padding:8px;background:#fff;" />
            </td>
          </tr>

          ${data.badgeImageCid ? `
          <!-- Badge -->
          <tr>
            <td style="padding:8px 32px 24px;text-align:center;">
              <p style="margin:0 0 12px;color:#64748b;font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:1px;">Your Event Badge</p>
              <img src="cid:${data.badgeImageCid}" alt="Event Badge" width="300" style="border:1px solid #e2e8f0;border-radius:8px;background:#fff;" />
            </td>
          </tr>
          ` : ''}

          <!-- Footer -->
          <tr>
            <td style="padding:24px 32px;background-color:#f8fafc;border-top:1px solid #e2e8f0;text-align:center;">
              <p style="margin:0;color:#94a3b8;font-size:12px;line-height:1.6;">
                This is an automated email. Please do not reply.<br/>
                If you did not book this ticket, please contact the event organizer.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}
