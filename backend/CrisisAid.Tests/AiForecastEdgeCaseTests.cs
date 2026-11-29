using CrisisAid.Api.Services.AI;
using Xunit;

namespace CrisisAid.Tests;

public class AiForecastEdgeCaseTests
{
    private readonly AiForecastService _service = new();

    [Fact]
    public void ForecastIgnoresFutureRequests()
    {
        var asOf = new DateTime(2026, 11, 28, 12, 0, 0, DateTimeKind.Utc);

        var demand = new[]
        {
            new ForecastDemandPoint(
                Guid.NewGuid(),
                "Colombo",
                "Food",
                "packs",
                asOf.AddDays(1),
                10)
        };

        var results = _service.Forecast(
            demand,
            Array.Empty<ForecastStockPoint>(),
            asOf);

        Assert.Empty(results);
    }

    [Fact]
    public void ForecastIgnoresZeroAndNegativeQuantities()
    {
        var asOf = new DateTime(2026, 11, 28, 12, 0, 0, DateTimeKind.Utc);
        var crisisId = Guid.NewGuid();

        var demand = new[]
        {
            new ForecastDemandPoint(
                crisisId, "Colombo", "Food", "packs",
                asOf.AddDays(-1), 0),

            new ForecastDemandPoint(
                crisisId, "Colombo", "Food", "packs",
                asOf.AddDays(-2), -5)
        };

        var results = _service.Forecast(
            demand,
            Array.Empty<ForecastStockPoint>(),
            asOf);

        Assert.Empty(results);
    }
}
