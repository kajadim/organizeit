using backend.Models;
using Microsoft.Extensions.Options;
using MongoDB.Driver;

namespace backend.Data
{
    public class MongoDbService
    {
        private readonly IMongoCollection<Student> _students;

        public MongoDbService(IConfiguration config)
        {
            var client = new MongoClient(config["MongoDbSettings:ConnectionString"]);
            var database = client.GetDatabase(config["MongoDbSettings:DatabaseName"]);
            _students = database.GetCollection<Student>("students");
        }

        public async Task<List<Student>> GetAllAsync() =>
            await _students.Find(_ => true).ToListAsync();

        public async Task<Student?> GetByIdAsync(string id) =>
            await _students.Find(s => s.Id == id).FirstOrDefaultAsync();

        public async Task CreateAsync(Student student) =>
            await _students.InsertOneAsync(student);

        public async Task UpdateAsync(string id, Student student) =>
            await _students.ReplaceOneAsync(s => s.Id == id, student);

        public async Task DeleteAsync(string id) =>
            await _students.DeleteOneAsync(s => s.Id == id);
    }
}