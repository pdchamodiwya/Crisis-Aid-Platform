using CrisisAid.Api.Domain;
using CrisisAid.Api.Services;
using Xunit;

namespace CrisisAid.Tests;

public class AiDecisionServiceTests
{
    [Fact]
    public void EmergencyMedicalRequestReceivesHigherPriority()
    {
        var request = new AssistanceRequest
        {
            Category = "Other",
            Description = "An injured person urgently needs medical help",
            Urgency = "High",
            MedicalEmergency = true,
            PeopleAffected = 1
        };

        var result = AiDecisionService.Fallback(request);

        Assert.Equal("Medicine", result.Category);
        Assert.Equal(83, result.Priority);
        Assert.Equal("transparent-heuristic-v1", result.Model);
        Assert.InRange(result.Confidence, 0.0, 1.0);
    }

    [Fact]
    public void EmergencyPriorityIsHigherThanSameNonEmergencyRequest()
    {
        var normalRequest = new AssistanceRequest
        {
            Category = "Food",
            Description = "Food is needed",
            Urgency = "High",
            MedicalEmergency = false,
            PeopleAffected = 1
        };

        var emergencyRequest = new AssistanceRequest
        {
            Category = "Food",
            Description = "Food is needed",
            Urgency = "High",
            MedicalEmergency = true,
            PeopleAffected = 1
        };

        var normalResult = AiDecisionService.Fallback(normalRequest);
        var emergencyResult = AiDecisionService.Fallback(emergencyRequest);

        Assert.Equal(68, normalResult.Priority);
        Assert.Equal(83, emergencyResult.Priority);
        Assert.True(emergencyResult.Priority > normalResult.Priority);
    }
}
