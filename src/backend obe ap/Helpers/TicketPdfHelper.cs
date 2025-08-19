using QRCoder;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace backend_obe_ap.Helpers
{
    public static class TicketPdfHelper
    {
        public static byte[] MakeTicketPdf(string ticketTypeName, string eventName, string ticketInstanceId,string frontendBaseUrl)
        {
            var baseUrl = (frontendBaseUrl ?? "").TrimEnd('/');
            var verifyUrl = $"{baseUrl}/verify?tid={ticketInstanceId}";

            var gen = new QRCodeGenerator();
            var data = gen.CreateQrCode(verifyUrl, QRCodeGenerator.ECCLevel.M);
            var png = new PngByteQRCode(data).GetGraphic(5);

            var bytes = Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Margin(20);
                    page.Content().Column(col =>
                    {
                        col.Item().Text("Ticket").FontSize(20).SemiBold();
                        col.Item().Text($"Event: {eventName}");
                        col.Item().Text($"Type: {ticketTypeName}");
                        col.Item().PaddingVertical(10);
                        col.Item().Image(png);
                        col.Item().PaddingTop(8).Text(t =>
                        {
                            t.Span("Provera: ");
                            t.Hyperlink("Verify", verifyUrl).Underline();
                        });
                    });
                });
            }).GeneratePdf();

            return bytes;
        }
    }
}
