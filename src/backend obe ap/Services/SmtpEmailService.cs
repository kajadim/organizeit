using backend_obe_ap.Models;
using Microsoft.Extensions.Options;
using System.Net.Mail;
using System.Net;

namespace backend_obe_ap.Services
{
    public class SmtpEmailService : IEmailService
    {
        private readonly EmailSettings _settings;
        public SmtpEmailService(IOptions<EmailSettings> settings)
        {
            _settings = settings.Value;
        }

        public async Task SendEmailAsync(string to, string subject, string body, IEnumerable<EmailAttachment>? attachments = null)
        {

            Console.WriteLine($"[SMTP] Pokušavam slanje email-a na {to}");
            Console.WriteLine($"[SMTP] Host: {_settings.Host}, Port: {_settings.Port}, SSL: {_settings.EnableSsl}");
            Console.WriteLine($"[SMTP] From: {_settings.From}");

            using var smtp = new SmtpClient(_settings.Host, _settings.Port)
            {
                Credentials = new NetworkCredential(_settings.User, _settings.Password),
                EnableSsl = _settings.EnableSsl
            };

            using var message = new MailMessage(_settings.From, to, subject, body)
            {
                IsBodyHtml = false
            };

            if (attachments != null)
            {
                foreach (var a in attachments)
                {
                    message.Attachments.Add(new Attachment(new MemoryStream(a.Content), a.FileName));
                }
            }

            await smtp.SendMailAsync(message);
            Console.WriteLine($"[SMTP] Email uspešno poslat na {to}");
        }
    }
}
