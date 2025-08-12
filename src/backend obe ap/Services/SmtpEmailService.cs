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

        public async Task SendEmailAsync(string to, string subject, string body, byte[] attachment = null, string attachmentName = null)
        {
            using var smtp = new SmtpClient(_settings.Host, _settings.Port)
            {
                Credentials = new NetworkCredential(_settings.User, _settings.Password),
                EnableSsl = _settings.EnableSsl
            };

            using var message = new MailMessage(_settings.From, to, subject, body);

            if (attachment != null && attachmentName != null)
            {
                message.Attachments.Add(new Attachment(new MemoryStream(attachment), attachmentName));
            }

            await smtp.SendMailAsync(message);
        }
    }
}
