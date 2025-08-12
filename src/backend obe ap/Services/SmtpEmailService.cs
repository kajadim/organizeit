using backend_obe_ap.Models;
using Microsoft.Extensions.Options;
using System.Net.Mail;
using System.Net;

namespace backend_obe_ap.Services
{
    public class SmtpEmailService : IEmailService
    {
        private readonly EmailSettings _cfg;
        public SmtpEmailService(IOptions<EmailSettings> cfg) => _cfg = cfg.Value;

        public async Task SendAsync(
            string to, string subject, string body,
            List<(string FileName, byte[] Bytes, string ContentType)> attachments)
        {
            if (!_cfg.Enabled) return;

            using var msg = new MailMessage
            {
                From = new MailAddress(_cfg.From),
                Subject = subject,
                Body = body,
                IsBodyHtml = false
            };
            msg.To.Add(to);

            foreach (var (fileName, bytes, contentType) in attachments ?? new())
                msg.Attachments.Add(new Attachment(new MemoryStream(bytes), fileName, contentType));

            using var client = new SmtpClient(_cfg.Host, _cfg.Port)
            {
                EnableSsl = _cfg.EnableSsl,
                Credentials = new NetworkCredential(_cfg.User, _cfg.Password)
            };

            await client.SendMailAsync(msg);
        }
    }
}
