using Backend.DTOs;
using Backend.Models;

namespace Backend.Services
{
    public interface IOrganizerService
    {
        Task<OrganizerDTO> CreateAsync(CreateOrganizerDTO dto);
        Task<OrganizerDTO> GetByEmailAsync(string email);
    }
}
