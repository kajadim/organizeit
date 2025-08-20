using backend.Models;
using MongoDB.Driver;

namespace backend.Data
{
    public class BookService
    {
        private readonly IMongoCollection<Book> _books;

        public BookService(MongoDbService mongoDbService)
        {
            _books = mongoDbService.Database.GetCollection<Book>("books");
        }

        public async Task<List<Book>> GetAsync()
        {
            return await _books.Find(_ => true).ToListAsync();
        }

        public async Task<Book?> GetAsync(string id)
        {
            return await _books.Find(b => b.Id == id).FirstOrDefaultAsync();
        }

        public async Task CreateAsync(Book book)
        {
            await _books.InsertOneAsync(book);
        }

        public async Task UpdateAsync(string id, Book bookIn)
        {
            await _books.ReplaceOneAsync(b => b.Id == id, bookIn);
        }

        public async Task RemoveAsync(string id)
        {
            await _books.DeleteOneAsync(b => b.Id == id);
        }
    }
}
