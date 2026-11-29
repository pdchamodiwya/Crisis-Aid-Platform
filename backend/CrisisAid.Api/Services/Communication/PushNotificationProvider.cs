using CrisisAid.Api.Data;
using CrisisAid.Api.Domain;
using Microsoft.EntityFrameworkCore;

namespace CrisisAid.Api.Services.Communication;

public class PushNotificationProvider(
    AidDbContext db,
    IConfiguration config)
    : INotificationProvider
{
    public string Channel => "Push";

    public async Task<DeliveryResult> SendAsync(
        OutboxMessage message,
        UserAccount recipient,
        CancellationToken cancellationToken)
    {
        var preference =
            await db.CommunicationPreferences
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    x => x.UserId == recipient.Id,
                    cancellationToken);

        if (preference == null || !preference.PushEnabled)
        {
            return new DeliveryResult("Skipped");
        }

        var subject = config["Push:Subject"];
        var publicKey = config["Push:PublicKey"];
        var privateKey = config["Push:PrivateKey"];

        if (string.IsNullOrWhiteSpace(subject) ||
            string.IsNullOrWhiteSpace(publicKey) ||
            string.IsNullOrWhiteSpace(privateKey))
        {
            return new DeliveryResult("NotConfigured");
        }

        var subscriptions =
            await db.PushSubscriptions
                .AsNoTracking()
                .Where(x => x.UserId == recipient.Id && x.IsActive)
                .ToListAsync(cancellationToken);

        if (subscriptions.Count == 0)
        {
            return new DeliveryResult("Skipped");
        }

        var vapidDetails = new WebPush.VapidDetails(
            subject,
            publicKey,
            privateKey);

        var payload =
            System.Text.Json.JsonSerializer.Serialize(new
            {
                title = message.Subject,
                body = message.Body,
                eventKey = message.EventKey
            });

        using var client = new WebPush.WebPushClient();

        foreach (var storedSubscription in subscriptions)
        {
            var subscription = new WebPush.PushSubscription(
                storedSubscription.Endpoint,
                storedSubscription.P256dh,
                storedSubscription.Auth);

            await client.SendNotificationAsync(
                subscription,
                payload,
                vapidDetails,
                cancellationToken);
        }

        return new DeliveryResult("ProviderAccepted");
    }
}
