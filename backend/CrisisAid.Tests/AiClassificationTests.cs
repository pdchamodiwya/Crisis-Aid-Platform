using CrisisAid.Api.Services.AI;
using Xunit;

namespace CrisisAid.Tests;

public class AiClassificationTests
{
    private readonly AiClassificationService _service = new();

    [Theory]
    [InlineData("Food", "We need food and rice for hungry families", "Food")]
    [InlineData("Other", "We urgently need clean drinking water", "Water")]
    [InlineData("Other", "An injured person needs medical help", "Medicine")]
    [InlineData("Other", "Our house was destroyed and we need shelter", "Shelter")]
    [InlineData("Other", "We need a vehicle for transport", "Transport")]
    [InlineData("Other", "A wheelchair user needs mobility assistance", "Accessibility")]
    public void ClassifyDetectsExpectedCategory(
        string selectedCategory,
        string description,
        string expectedCategory)
    {
        var result = _service.Classify(selectedCategory, description);

        Assert.Equal(expectedCategory, result.RecommendedCategory);
        Assert.InRange(result.Confidence, 0.50, 0.95);
        Assert.Equal("keyword-classification-v1", result.Strategy);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void ClassifyRetainsSelectedCategoryForEmptyDescription(
        string? description)
    {
        var result = _service.Classify("Food", description!);

        Assert.Equal("Food", result.RecommendedCategory);
        Assert.Equal(0.0, result.Confidence);
        Assert.Contains("empty", result.Rationale);
    }

    [Fact]
    public void ClassifyRetainsSelectedCategoryWhenNoKeywordsMatch()
    {
        var result = _service.Classify(
            "Other",
            "Please help our family during this difficult time.");

        Assert.Equal("Other", result.RecommendedCategory);
        Assert.Equal(0.40, result.Confidence);
        Assert.Contains("human review", result.Rationale);
    }
}
