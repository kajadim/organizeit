using backend_obe_ap.Models;
using Microsoft.Extensions.Options;
using MongoDB.Driver;

namespace backend_obe_ap.Services
{
    public class NotificationService
    {
        private readonly IMongoCollection<Notification> _notifications;
        public NotificationService(IOptions<MongoDbSettings> settings)
        {
            var client = new MongoClient(settings.Value.ConnectionString);
            var db = client.GetDatabase(settings.Value.DatabaseName);
            _notifications = db.GetCollection<Notification>(settings.Value.NotificationCollectionName);
        }
        public async Task<List<Notification>> GetNotificationsForUser(string userId)
        {
            return await _notifications.Find(n => n.UserId == userId).SortByDescending(n => n.Timestamp).ToListAsync();
        }
        public async Task AddNotification(string userId, string message)
        {
            var notif = new Notification
            {
                UserId = userId,
                Message = message,
                Timestamp = DateTime.UtcNow
            };

            await _notifications.InsertOneAsync(notif);
        }

        public async Task AddNotifications(List<string> userIds, string message)
        {
            var notifs = userIds.Select(id => new Notification
            {
                UserId = id,
                Message = message,
                Timestamp = DateTime.UtcNow
            }).ToList();

            if (notifs.Any())
                await _notifications.InsertManyAsync(notifs);
        }

        public async Task DeleteNotificationsForUser(string userId)
        {
            await _notifications.DeleteManyAsync(n => n.UserId == userId);
        }
    }
}
