using backend_obe_ap.Hubs;
using backend_obe_ap.Models;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
using MongoDB.Driver;

namespace backend_obe_ap.Services
{
    public class NotificationService
    {
        private readonly IMongoCollection<Notification> _notifications;
        private readonly IHubContext<NotificationHub> _hub;      
        private readonly ILogger<NotificationService> _logger;

        public NotificationService(IOptions<MongoDbSettings> settings, IHubContext<NotificationHub> hub, ILogger<NotificationService> logger)
        {
            var client = new MongoClient(settings.Value.ConnectionString);
            var db = client.GetDatabase(settings.Value.DatabaseName);
            _notifications = db.GetCollection<Notification>(settings.Value.NotificationCollectionName);
            _hub = hub;
            _logger = logger;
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

        public async Task AddNotifications(List<string> userIds, string message, string type, string event_id)
        {
            var notifs = userIds.Select(id => new Notification
            {
                Id = ObjectId.GenerateNewId().ToString(),
                UserId = id,
                Message = message,
                Type = type,
                EventId = event_id,
                Timestamp = DateTime.UtcNow
            }).ToList();

            if (notifs.Any())
                await _notifications.InsertManyAsync(notifs);

            try
            {
                foreach (var notif in notifs)
                {
                    await _hub.Clients
                        .User(notif.UserId)
                        .SendAsync("NotificationCreated", notif);

                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "SignalR emit failed for type {Type}", type);
            }
        }

        public async Task DeleteNotificationsForUser(string userId)
        {
            await _notifications.DeleteManyAsync(n => n.UserId == userId);
        }
    }
}
