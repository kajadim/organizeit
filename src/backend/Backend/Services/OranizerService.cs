using Backend.Data;
using Backend.DTOs;
using Backend.Models;
using Microsoft.Extensions.Options;
using MongoDB.Driver;

namespace Backend.Services
{

    public class OrganizerService : IOrganizerService
    {
        private readonly AppDbContext _context;

        public OrganizerService(AppDbContext context)
        {
            _context = context;
        }
        public async Task<OrganizerDTO> CreateAsync(CreateOrganizerDTO dto)
        {
            ValidateCreateDto(dto);
            var newOrganizer = new Organizer
            {
                Name = dto.Name,
                Surname = dto.Surname,
                Email = dto.Email,
                Password = dto.Password // hash!!
            };
            try
            {
                var existing = await GetByEmailAsync(dto.Email);
                if (existing != null)
                    throw new MongoException("An organizer with this email already exists.");
                await _context.OrganizerCollection.InsertOneAsync(newOrganizer);
                
                return MapToDto(newOrganizer);
            }
            catch(MongoException ex)
            {
                throw new MongoException($"Failed to create organizer : {ex.Message}");
            }

        }

        public async Task<OrganizerDTO> GetByEmailAsync(string email)
        {
            try
            {
                var organizer = await _context.OrganizerCollection.Find(o => o.Email == email).FirstOrDefaultAsync();
                if (organizer == null)
                    return null;
                return MapToDto(organizer);
            }
            catch (MongoException ex)
            {
                throw new MongoException($"Failed to find email : {ex.Message}");
            }
        }

        private static void ValidateCreateDto(CreateOrganizerDTO dto)
        {
            if (dto == null)
                throw new MongoException("Organizer data is required");
            if (string.IsNullOrEmpty(dto.Name))
                throw new MongoException("Organizer name is required");
            if (string.IsNullOrEmpty(dto.Surname))
                throw new MongoException("Organizer surname is required");
            if (string.IsNullOrEmpty(dto.Email))
                throw new MongoException("Organizer email is required");
            if (string.IsNullOrEmpty(dto.Password))
                throw new MongoException("Organizer password is required");
        }

        public OrganizerDTO MapToDto(Organizer organizer)
        {
            return new OrganizerDTO
            {
                Id = organizer.Id.ToString(),
                Name = organizer.Name,
                Surname = organizer.Surname,
                Email = organizer.Email
            };
        }
    }
}
