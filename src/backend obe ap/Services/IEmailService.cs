namespace backend_obe_ap.Services
{
    public interface IEmailService
    {
        Task SendAsync(
            string to,
            string subject,
            string body,
            List<(string FileName, byte[] Bytes, string ContentType)> attachments);
    }
}
