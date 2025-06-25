namespace Backend.Services.Auth
{
    public interface ITokenService
    {
        string GenerateToken(string email);
    }
}
