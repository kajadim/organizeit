using CrudDotnetApi.Models;
using CrudDotnetApi.Services;

var builder = WebApplication.CreateBuilder(args);

// Omogući API kontrolere
builder.Services.AddControllers();

// Registruj servis koji koristiš u kontroleru
builder.Services.AddSingleton<ItemService>();

// Swagger za testiranje (opciono)
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// CORS za React i mobilni frontend
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// MongoDB konfiguracija
builder.Services.Configure<MongoDbSettings>(
    builder.Configuration.GetSection("MongoDB"));

var app = builder.Build();

app.UseCors();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.Run("http://0.0.0.0:5221");

