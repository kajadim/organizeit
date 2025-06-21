namespace MongoDbProductAPI.Domain.Constract
{
    public class MongoDBSettings
    {
        public string ConnectionURI { get; set; } = null!; //konekcija sa username i pass sa sajta mongodb 109.245.197.55
        public string DatabaseName { get; set; }=null!;//baza kako se zove

        public string CollectionName { get; set; }=null!;//lista kako se zove ispod baze upisujes

    }
}
