using MongoDbProductAPI.Data;
using MongoDbProductAPI.Domain.Constract;
using MongoDbProductAPI.Domain.Extensions;
using MongoDbProductAPI.Service;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.ConfigureCors(builder.Configuration);
// Add services to the container.

builder.Services.AddControllers();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();
//opavezna linija dole
builder.Services.AddSingleton<AppDbContext>();
builder.Services.Configure<MongoDBSettings>(builder.Configuration.GetSection("MongoDB")); //Regitrovanje json i moingdo db
builder.Services.AddScoped<IProductSevice, ProductSevice>();

 
//dovde obaveznoo
var app = builder.Build();


app.UseCors("CorsPolicy");// kao sto pise u ConfAppServ i da poveze sa reactom !!
// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.Run();
