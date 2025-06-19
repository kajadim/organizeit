using CrudDotnetApi.Models;
using CrudDotnetApi.Services;


var builder = WebApplication.CreateBuilder(args);

// Omogući API kontrolere
builder.Services.AddControllers();

// Registruj servis koji koristiš u kontroleru
builder.Services.AddSingleton<CrudDotnetApi.Services.ItemService>();

// Swagger za testiranje (opciono)
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// CORS za React frontend
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

builder.Services.Configure<MongoDbSettings>(
    builder.Configuration.GetSection("MongoDB")); // ← Ovo odgovara ključnoj reči u appsettings.json

builder.Services.AddSingleton<ItemService>();


var app = builder.Build();

app.UseCors();

// Swagger za razvoj
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

app.UseAuthorization();

// Mape kontrolera
app.MapControllers();

app.Run();
