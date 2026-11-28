using CrisisAid.Api.Data;
using CrisisAid.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace CrisisAid.Api.Services;

public static class AnomalyInvestigationEndpoints
{
    public static void Map(RouteGroupBuilder api)
    {
        api.MapPost("/insights/anomalies/scan", async (HttpContext ctx, AidDbContext db) =>
        {
            var all = await db.Requests
                .AsNoTracking()
                .OrderByDescending(x => x.CreatedAt)
                .Take(500)
                .ToListAsync();

            var existingIds = (await db.AnomalyInvestigations.Select(x => x.RequestId).ToListAsync()).ToHashSet();

            var created = new List<AnomalyInvestigation>();
            var actor = Access.UserId(ctx.User);

            foreach (var request in all)
            {
                var sameCitizen = all.Count(other =>
                    other.Id != request.Id &&
                    other.CitizenId == request.CitizenId &&
                    Math.Abs((other.CreatedAt - request.CreatedAt).TotalHours) < 24);

                var unusualQuantity =
                    request.RequestedQuantity > Math.Max(50, request.PeopleAffected * 20);

                if ((sameCitizen < 3 && !unusualQuantity) ||
                    existingIds.Contains(request.Id))
                    continue;

                var reasons = new List<string>();

                if (unusualQuantity)
                    reasons.Add("Requested quantity exceeds simple review threshold");

                if (sameCitizen >= 3)
                    reasons.Add("Multiple requests from the same account in 24 hours");

                var investigation = new AnomalyInvestigation
                {
                    RequestId = request.Id,
                    Reason = string.Join("; ", reasons),
                    Severity = unusualQuantity ? "High" : "Medium",
                    Status = "Open"
                };

                db.AnomalyInvestigations.Add(investigation);

                TraceLog.Add(
                    db,
                    "AnomalyInvestigation",
                    investigation.Id,
                    "CreatedByAnomalyScan",
                    actor,
                    new { investigation.RequestId, investigation.Reason, investigation.Severity });

                TraceLog.History(
                    db,
                    request.Id,
                    actor,
                    "Anomaly investigation opened",
                    investigation.Reason);

                created.Add(investigation);
                existingIds.Add(request.Id);
            }

            await db.SaveChangesAsync();

            return Results.Ok(new
            {
                scannedRequests = all.Count,
                investigationsCreated = created.Count,
                message = "Anomaly flags require human investigation. No assistance decision was changed.",
                investigations = created.Select(x => new
                {
                    x.Id,
                    x.RequestId,
                    x.Reason,
                    x.Severity,
                    x.Status,
                    x.CreatedAt
                })
            });
        }).RequireAuthorization(p =>
            p.RequireRole(Roles.Coordinator, Roles.CaseManager, Roles.Admin));
    }
}
