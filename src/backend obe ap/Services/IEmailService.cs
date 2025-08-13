namespace backend_obe_ap.Services
{
    public record EmailAttachment(string FileName, byte[] Content);
    public interface IEmailService
    {
        Task SendEmailAsync(string to, string subject, string body, IEnumerable<EmailAttachment>? attachments = null);
    }
}
