using backend_mob.Models;
using Microsoft.Extensions.Options;
using MongoDB.Driver;

namespace backend_mob.Data
{
    public class MongoDbSettings
    {
        public string ConnectionString { get; set; }
        public string DatabaseName { get; set; }
    }

    public class StudentService
    {
        private readonly IMongoCollection<Student> _students;

        public StudentService(IOptions<MongoDbSettings> mongoDbSettings)
        {
            var client = new MongoClient(mongoDbSettings.Value.ConnectionString);
            var database = client.GetDatabase(mongoDbSettings.Value.DatabaseName);

            _students = database.GetCollection<Student>("students");
        }

        public List<Student> Get() =>
            _students.Find(student => true).ToList();

        public Student Get(string id) =>
            _students.Find<Student>(student => student.Id == id).FirstOrDefault();

        public Student Create(Student student)
        {
            _students.InsertOne(student);
            return student;
        }

        public void Update(string id, Student studentIn)
        {
            var filter = Builders<Student>.Filter.Eq(s => s.Id, id);

            var update = Builders<Student>.Update
                .Set(s => s.Ime, studentIn.Ime)
                .Set(s => s.Prezime, studentIn.Prezime)
                .Set(s => s.BrojIndeksa, studentIn.BrojIndeksa)
                .Set(s => s.GodinaUpisa, studentIn.GodinaUpisa);

            _students.UpdateOne(filter, update);
        }

        public void Remove(string id) =>
            _students.DeleteOne(student => student.Id == id);
    }
}
