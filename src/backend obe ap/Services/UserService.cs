using backend_obe_ap.DTOs;
using backend_obe_ap.Models;
using Microsoft.Extensions.Options;
using MongoDB.Bson;
using MongoDB.Driver;

namespace backend_obe_ap.Services
{
    public class UserService
    {
        private readonly IMongoCollection<User> _users;
        private readonly TicketTypeService _ticketTypeService;
        public UserService(IOptions<MongoDbSettings> settings, TicketTypeService ticketTypeService)
        {
            var client = new MongoClient(settings.Value.ConnectionString);
            var db = client.GetDatabase(settings.Value.DatabaseName);
            _users = db.GetCollection<User>(settings.Value.UsersCollectionName);
            _ticketTypeService = ticketTypeService;
        }

        public async Task<UserDto> GetById(string id)
        {
            var user = await _users.Find(u => u.Id == id).FirstOrDefaultAsync();
            if (user == null) return null;

            return new UserDto
            {
                Name = user.Name,
                Surname = user.Surname,
                Email = user.Email,
                Balance = user.Balance,
                UserTicket = user.UserTicket
            };
        }

        public async Task<bool> BuyTicket(TicketPurchaseDto dto)
        {
            var user = await _users.Find(u => u.Id == dto.UserId).FirstOrDefaultAsync();
            if (user == null) return false;

            UserTicket newTicket = new UserTicket
            {
                Id = ObjectId.GenerateNewId().ToString(),
                EventId = dto.EventId,
                ReservedItem = dto.ReservedItem ?? new List<UserTicketResource>(),
                TicketTypeId = null // default
            };

            // Ako je odabrao kartu
            if (!string.IsNullOrEmpty(dto.TicketTypeId))
            {
                var ticketType = await _ticketTypeService.GetById(dto.TicketTypeId);
                if (ticketType == null) return false;

                if (user.Balance < ticketType.Price) return false;

                bool success = await _ticketTypeService.TryIncrementSoldAsync(dto.TicketTypeId);
                if (!success) return false;

                user.Balance -= ticketType.Price;

                newTicket.TicketTypeId = ticketType.Id;
            }

            newTicket.UserId = user.Id;

          
            user.UserTicket.Add(newTicket);

            
            var filter = Builders<User>.Filter.Eq(u => u.Id, user.Id);
            var update = Builders<User>.Update
                .Set(u => u.Balance, user.Balance)
                .Set(u => u.UserTicket, user.UserTicket);

            var result = await _users.UpdateOneAsync(filter, update);
            return result.ModifiedCount > 0;

        }
    }

    
}
