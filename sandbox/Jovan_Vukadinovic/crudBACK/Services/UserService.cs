using CRUDAppBackend.Models;
using MongoDB.Driver;

namespace CRUDAppBackend.Services;

public class UserService
{
    private readonly IMongoCollection<User> _users;

    public UserService(IConfiguration config)
    {
        var client = new MongoClient(config["UserDatabaseSettings:ConnectionString"]);
        var database = client.GetDatabase(config["UserDatabaseSettings:DatabaseName"]);
        _users = database.GetCollection<User>(config["UserDatabaseSettings:CollectionName"]);
    }

    public List<User> Get() => _users.Find(u => true).ToList();
    public User Get(string id) => _users.Find(u => u.Id == id).FirstOrDefault();
    public User Create(User user) { _users.InsertOne(user); return user; }
    public void Update(string id, User user) => _users.ReplaceOne(u => u.Id == id, user);
    public void Delete(string id) => _users.DeleteOne(u => u.Id == id);
}
