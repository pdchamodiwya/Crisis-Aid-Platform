using CrisisAid.Api.Domain;
using CrisisAid.Api.Services.AI;
using Xunit;

namespace CrisisAid.Tests;

public class AiDuplicateDetectionTests
{
    private readonly AiDuplicateDetectionService _service = new();

    private static AssistanceRequest CreateRequest(
        Guid? id = null,
        Guid? crisisId = null,
        string category = "Water",
        string description = "Need clean drinking water for affected families",
        DateTime? createdAt = null,
        double latitude = 6.9271,
        double longitude = 79.8612)
    {
        return new AssistanceRequest
        {
            Id = id ?? Guid.NewGuid(),
            CrisisId = crisisId ?? Guid.NewGuid(),
            Category = category,
            Description = description,
            CreatedAt = createdAt ?? new DateTime(2026, 11, 28, 12, 0, 0, DateTimeKind.Utc),
            Latitude = latitude,
            Longitude = longitude
        };
    }

    [Fact]
    public void SimilarRequestsWithinSameCrisisArePotentialDuplicates()
    {
        var crisisId = Guid.NewGuid();

        var first = CreateRequest(crisisId: crisisId);
        var second = CreateRequest(
            crisisId: crisisId,
            description: "Need clean drinking water for affected families urgently"
        );

        var result = _service.Compare(first, second);

        Assert.True(result.IsPotentialDuplicate);
        Assert.True(result.SimilarityScore >= 0.35);
        Assert.Equal("jaccard-location-time-v1", result.Strategy);
    }

    [Fact]
    public void SameRequestIdIsNotReportedAsDuplicate()
    {
        var id = Guid.NewGuid();
        var crisisId = Guid.NewGuid();

        var first = CreateRequest(id: id, crisisId: crisisId);
        var second = CreateRequest(id: id, crisisId: crisisId);

        var result = _service.Compare(first, second);

        Assert.False(result.IsPotentialDuplicate);
        Assert.Equal(0, result.SimilarityScore);
        Assert.Contains("same request", result.Reason);
    }

    [Fact]
    public void RequestsFromDifferentCrisesAreNotDuplicates()
    {
        var first = CreateRequest();
        var second = CreateRequest(
            crisisId: Guid.NewGuid(),
            description: first.Description
        );

        var result = _service.Compare(first, second);

        Assert.False(result.IsPotentialDuplicate);
        Assert.Equal(0, result.SimilarityScore);
        Assert.Contains("different crises", result.Reason);
    }

    [Fact]
    public void RequestsMoreThanFourteenDaysApartAreNotDuplicates()
    {
        var crisisId = Guid.NewGuid();
        var first = CreateRequest(crisisId: crisisId);

        var second = CreateRequest(
            crisisId: crisisId,
            createdAt: first.CreatedAt.AddDays(15),
            description: first.Description
        );

        var result = _service.Compare(first, second);

        Assert.False(result.IsPotentialDuplicate);
        Assert.Contains("Within 14 days: False", result.Reason);
    }

    [Fact]
    public void DifferentCategoriesAreNotPotentialDuplicates()
    {
        var crisisId = Guid.NewGuid();
        var first = CreateRequest(crisisId: crisisId);

        var second = CreateRequest(
            crisisId: crisisId,
            category: "Food",
            description: first.Description
        );

        var result = _service.Compare(first, second);

        Assert.False(result.IsPotentialDuplicate);
        Assert.Contains("Category match: False", result.Reason);
    }

    [Fact]
    public void EmptyDescriptionsDoNotCauseAnException()
    {
        var crisisId = Guid.NewGuid();

        var first = CreateRequest(
            crisisId: crisisId,
            description: ""
        );

        var second = CreateRequest(
            crisisId: crisisId,
            description: ""
        );

        var result = _service.Compare(first, second);

        Assert.False(result.IsPotentialDuplicate);
    }
}
