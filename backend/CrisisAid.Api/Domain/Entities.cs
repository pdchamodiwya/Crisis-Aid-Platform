using System.ComponentModel.DataAnnotations;

namespace CrisisAid.Api.Domain;

public static class Roles
{
    public const string Citizen = "Citizen";
    public const string Coordinator = "EmergencyCoordinator";
    public const string CaseManager = "CaseManager";
    public const string Logistics = "LogisticsManager";
    public const string ShelterAdmin = "ShelterAdministrator";
    public const string VolunteerCoordinator = "VolunteerCoordinator";
    public const string Volunteer = "Volunteer";
    public const string Donor = "Donor";
    public const string Funding = "FundingOfficer";
    public const string Partner = "PartnerOfficer";
    public const string Admin = "SystemAdministrator";
    public const string Staff = Coordinator + "," + CaseManager + "," + Logistics + "," + ShelterAdmin + "," + VolunteerCoordinator + "," + Funding + "," + Partner + "," + Admin;
}
public class RoleDefinition { public Guid Id {get;set;}=Guid.NewGuid(); public string Name {get;set;}=""; public string Description {get;set;}=""; }
public class PermissionDefinition { public Guid Id {get;set;}=Guid.NewGuid(); public string Code {get;set;}=""; public string Description {get;set;}=""; }
public class RolePermission { public Guid RoleDefinitionId {get;set;} public Guid PermissionDefinitionId {get;set;} }
public class Organisation { public Guid Id {get;set;}=Guid.NewGuid(); [MaxLength(120)] public string Name {get;set;}=""; public string Country {get;set;}="Sri Lanka"; public string Type {get;set;}="NGO"; }
public class UserAccount
{
    public Guid Id {get;set;}=Guid.NewGuid(); [MaxLength(160)] public string Email {get;set;}="";
    [MaxLength(120)] public string DisplayName {get;set;}=""; public string PasswordHash {get;set;}="";
    [MaxLength(48)] public string Role {get;set;}=Roles.Citizen; public Guid? RoleId {get;set;} public Guid? OrganisationId {get;set;}
    public DateTime CreatedAt {get;set;}=DateTime.UtcNow; public bool IsActive {get;set;}=true;
}
public class CrisisEvent
{
    public Guid Id {get;set;}=Guid.NewGuid(); public string Name {get;set;}="";
    public string Type {get;set;}="Flood"; public string Country {get;set;}="Sri Lanka";
    public string Area {get;set;}=""; public string Status {get;set;}="Active";
    public DateTime StartedAt {get;set;}=DateTime.UtcNow;
}
public class ServiceArea { public Guid Id {get;set;}=Guid.NewGuid(); public Guid CrisisId {get;set;} public string Name {get;set;}=""; public double Latitude {get;set;} public double Longitude {get;set;} public double RadiusKm {get;set;}=25; }
public class AssistanceRequest
{
    public Guid Id {get;set;}=Guid.NewGuid(); public Guid CitizenId {get;set;} public Guid CrisisId {get;set;}
    public string Category {get;set;}="Other"; public string Description {get;set;}="";
    public string Urgency {get;set;}="Medium"; public string Status {get;set;}="Submitted";
    public int PeopleAffected {get;set;}=1; public int RequestedQuantity {get;set;}=1;
    [MaxLength(40)] public string Unit {get;set;}="unit-unspecified";
    public bool MedicalEmergency {get;set;} public bool AccessibilityNeeded {get;set;}
    public double Latitude {get;set;} public double Longitude {get;set;}
    public string? EvidenceUrl {get;set;} public Guid? AssignedOrganisationId {get;set;}
    public DateTime CreatedAt {get;set;}=DateTime.UtcNow; public DateTime UpdatedAt {get;set;}=DateTime.UtcNow;
}
public class RequestHistory { public Guid Id {get;set;}=Guid.NewGuid(); public Guid RequestId {get;set;} public Guid? ActorId {get;set;} public string Action {get;set;}=""; public string Notes {get;set;}=""; public DateTime At {get;set;}=DateTime.UtcNow; }
public class AiRecommendation
{
    public Guid Id {get;set;}=Guid.NewGuid(); public Guid RequestId {get;set;} public string RecommendedCategory {get;set;}="Other";
    public int Priority {get;set;} public double Confidence {get;set;} public string Rationale {get;set;}="";
    public string Model {get;set;}="rule-based-fallback-v1"; public string? PossibleDuplicateId {get;set;}
    public string ReviewStatus {get;set;}="Pending"; public Guid? ReviewedBy {get;set;}
    public string? HumanReason {get;set;} public int? FinalPriority {get;set;}
    public DateTime CreatedAt {get;set;}=DateTime.UtcNow; public DateTime? ReviewedAt {get;set;}
    [Timestamp] public byte[] RowVersion {get;set;} = Array.Empty<byte>();
}
public class ResourceItem
{
    public Guid Id {get;set;}=Guid.NewGuid(); public Guid? OrganisationId {get;set;} public string Name {get;set;}="";
    public string Category {get;set;}="Food"; public string Unit {get;set;}="packs";
    public int AvailableQuantity {get;set;} public int TotalQuantity {get;set;} public int ReservedQuantity {get;set;}
    public string Description {get;set;}=""; public string Condition {get;set;}="Good"; public string BatchNumber {get;set;}="";
    public string Area {get;set;}=""; public bool Accessible {get;set;}=true; public bool IsActive {get;set;}=true;
    public DateTime? ExpiresAt {get;set;} public DateTime CreatedAt {get;set;}=DateTime.UtcNow; public DateTime UpdatedAt {get;set;}=DateTime.UtcNow;
    public double Latitude {get;set;} public double Longitude {get;set;}
}
public class ResourceAllocation
{
    public Guid Id {get;set;}=Guid.NewGuid(); public Guid ResourceId {get;set;} public Guid RequestId {get;set;}
    public int Quantity {get;set;} public int QuantityRequested {get;set;} public int QuantityAllocated {get;set;} public int QuantityRemaining {get;set;}
    public string Status {get;set;}="Reserved"; public string Notes {get;set;}="";
    public Guid ApprovedBy {get;set;} public DateTime At {get;set;}=DateTime.UtcNow;
    public DateTime? DispatchedAt {get;set;}
}
public class Shelter
{
    public Guid Id {get;set;}=Guid.NewGuid(); public string Name {get;set;}="";
    public string Area {get;set;}=""; public int Capacity {get;set;} public int Occupancy {get;set;}
    public bool Accessible {get;set;} public string Facilities {get;set;}="";
    public double Latitude {get;set;} public double Longitude {get;set;} public string Status {get;set;}="Open";
    public string ContactName {get;set;}=""; public string ContactPhone {get;set;}=""; public string ContactEmail {get;set;}="";
    public string OpeningHours {get;set;}=""; public bool MedicalFacilities {get;set;} public bool SanitationFacilities {get;set;}
    public bool FoodAvailable {get;set;} public Guid? AdministratorId {get;set;}
}
public class ShelterAllocation
{
    public Guid Id {get;set;}=Guid.NewGuid(); public Guid ShelterId {get;set;} public Guid RequestId {get;set;}
    public int PeopleCount {get;set;} public Guid ApprovedBy {get;set;} public DateTime At {get;set;}=DateTime.UtcNow;
    public string Status {get;set;}="Reserved";
}
public class ShelterStay
{
    public Guid Id {get;set;}=Guid.NewGuid(); public Guid AllocationId {get;set;} public Guid HouseholdId {get;set;}
    public DateTime? CheckInAt {get;set;} public DateTime? CheckOutAt {get;set;} public int OccupancyCount {get;set;}
    public string Status {get;set;}="CheckedIn";
}
public class AssistanceCentre
{
    public Guid Id {get;set;}=Guid.NewGuid(); public string Name {get;set;}=""; public string Type {get;set;}="AssistanceCentre";
    public string Area {get;set;}=""; public string Facilities {get;set;}=""; public bool Accessible {get;set;}
    public string ContactName {get;set;}=""; public string ContactPhone {get;set;}=""; public string ContactEmail {get;set;}="";
    public string OpeningHours {get;set;}=""; public string Status {get;set;}="Open";
    public double Latitude {get;set;} public double Longitude {get;set;} public Guid? AdministratorId {get;set;}
}
public class ShelterSupplyRequest
{
    public Guid Id {get;set;}=Guid.NewGuid(); public Guid ShelterId {get;set;} public Guid RequestedBy {get;set;}
    public Guid CrisisId {get;set;} public string Category {get;set;}="Food"; public string Description {get;set;}="";
    public int Quantity {get;set;} public string Status {get;set;}="Pending"; public Guid? AssistanceRequestId {get;set;}
    public DateTime CreatedAt {get;set;}=DateTime.UtcNow; public DateTime UpdatedAt {get;set;}=DateTime.UtcNow;
}
public class VolunteerProfile
{
    public Guid Id {get;set;}=Guid.NewGuid(); public Guid UserId {get;set;} public string Skills {get;set;}="";
    public string Area {get;set;}=""; public bool Available {get;set;}=true; public bool Verified {get;set;}=false;
    public double? Latitude {get;set;} public double? Longitude {get;set;}
}
public class VolunteerSkill
{
    public Guid Id {get;set;}=Guid.NewGuid(); public Guid VolunteerId {get;set;} public string Name {get;set;}="";
    public bool Verified {get;set;} public Guid? VerifiedBy {get;set;} public DateTime? VerifiedAt {get;set;}
}
public class VolunteerAvailability
{
    public Guid Id {get;set;}=Guid.NewGuid(); public Guid VolunteerId {get;set;}
    public DateTime StartsAt {get;set;} public DateTime EndsAt {get;set;}
}
public class VolunteerQualification
{
    public Guid Id {get;set;}=Guid.NewGuid(); public Guid VolunteerId {get;set;} public string Name {get;set;}="";
    public string Issuer {get;set;}=""; public string Reference {get;set;}="";
    public bool Verified {get;set;} public Guid? VerifiedBy {get;set;} public DateTime? VerifiedAt {get;set;}
    public DateTime? ExpiresAt {get;set;}
}
public class VolunteerActivityLog
{
    public Guid Id {get;set;}=Guid.NewGuid(); public Guid VolunteerId {get;set;} public Guid? TaskId {get;set;}
    public Guid? ActorId {get;set;} public string Activity {get;set;}=""; public string Notes {get;set;}="";
    public decimal? HoursWorked {get;set;} public DateTime At {get;set;}=DateTime.UtcNow;
}
public class VolunteerCheckIn
{
    public Guid Id {get;set;}=Guid.NewGuid(); public Guid TaskId {get;set;} public Guid VolunteerId {get;set;}
    public DateTime At {get;set;}=DateTime.UtcNow; public double? Latitude {get;set;} public double? Longitude {get;set;}
    public string Area {get;set;}=""; public string Status {get;set;}="Received"; public Guid? ResolvedBy {get;set;}
    public DateTime? ResolvedAt {get;set;} public string ResolutionNotes {get;set;}="";
}
public class VolunteerTask
{
    public Guid Id {get;set;}=Guid.NewGuid(); public Guid? RequestId {get;set;} public Guid VolunteerId {get;set;}
    public string RequiredSkill {get;set;}=""; public string Description {get;set;}=""; public string Status {get;set;}="Assigned";
    public Guid AssignedBy {get;set;} public DateTime At {get;set;}=DateTime.UtcNow; public DateTime? CompletedAt {get;set;}
    public DateTime? ScheduledStartAt {get;set;} public int? DurationMinutes {get;set;} public string Urgency {get;set;}="Medium";
    public double? Latitude {get;set;} public double? Longitude {get;set;} public string DeclineReason {get;set;}="";
    public decimal? HoursWorked {get;set;} public string CompletionNotes {get;set;}=""; public bool CoordinatorVerified {get;set;}
    public Guid? VerifiedBy {get;set;} public DateTime? VerifiedAt {get;set;} public int CheckInIntervalMinutes {get;set;}=30;
    public DateTime? NextCheckInDueAt {get;set;} public DateTime? OverdueAlertSentAt {get;set;}
}
public class DonationCampaign
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public string Name { get; set; } = "";

    public string Description { get; set; } = "";

    public Guid CrisisId { get; set; }

    public Guid? OrganisationId { get; set; }

    public decimal TargetAmount { get; set; }

    public string Currency { get; set; } = "LKR";

    public string Status { get; set; } = "Open";

    public DateTime StartDate { get; set; } = DateTime.UtcNow;

    public DateTime? EndDate { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Guid? CreatedBy { get; set; }
}
public class Donation
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public Guid CampaignId { get; set; }

    public Guid DonorId { get; set; }

    public decimal Amount { get; set; }

    public string Currency { get; set; } = "LKR";

    public string Kind { get; set; } = "Monetary";

    public string Status { get; set; } = "PledgeRecorded";

    public string? TransactionReference { get; set; }

    public string? PaymentMethod { get; set; }

    public string? Notes { get; set; }

    public DateTime At { get; set; } = DateTime.UtcNow;

    public DateTime? ReceivedAt { get; set; }

    public Guid? ConfirmedBy { get; set; }
}
public class Notification
{
    public Guid Id {get;set;}=Guid.NewGuid(); public Guid RecipientId {get;set;} public string Title {get;set;}="";
    public string Message {get;set;}=""; public string Language {get;set;}="en";
    public bool Read {get;set;}=false; public DateTime At {get;set;}=DateTime.UtcNow;
    public string? EventKey { get; set; }
}
public class OutboxMessage
{
    public Guid Id {get;set;}=Guid.NewGuid(); public string EventKey {get;set;}="";
    public Guid RecipientId {get;set;} public string Subject {get;set;}=""; public string Body {get;set;}="";
    public string Status {get;set;}="Pending"; public int Attempts {get;set;}=0;
    public DateTime CreatedAt {get;set;}=DateTime.UtcNow; public DateTime? NextAttemptAt {get;set;}
    public string? LastError {get;set;}
    public string Channel { get; set; } = "Email";

public string Language { get; set; } = "en";

public string? ProviderMessageId { get; set; }

public DateTime? SentAt { get; set; }

public DateTime? LockedUntil { get; set; }

public Guid? ClaimToken { get; set; }

public Guid? PushSubscriptionId { get; set; }
}
public class AuditEvent
{
    public Guid Id {get;set;}=Guid.NewGuid(); public string EntityType {get;set;}=""; public Guid EntityId {get;set;}
    public string EventType {get;set;}=""; public Guid? ActorId {get;set;}
    public string DetailJson {get;set;}="{}"; public DateTime At {get;set;}=DateTime.UtcNow;
}

// Extended humanitarian modules: data is persisted and actions are audited.
public class PublicAlert { public Guid Id {get;set;}=Guid.NewGuid(); public Guid CrisisId {get;set;} public string Headline {get;set;}=""; public string Message {get;set;}=""; public string Severity {get;set;}="Advisory"; public string Language {get;set;}="en"; public string Status {get;set;}="Published"; public DateTime CreatedAt {get;set;}=DateTime.UtcNow; public Guid PublishedBy {get;set;} }
public class HouseholdProfile { public Guid Id {get;set;}=Guid.NewGuid(); public Guid UserId {get;set;} public string Area {get;set;}=""; public int Members {get;set;}=1; public bool AccessibilityNeeded {get;set;} public string Contact {get;set;}=""; public DateTime UpdatedAt {get;set;}=DateTime.UtcNow; }
public class AssistanceFeedback { public Guid Id {get;set;}=Guid.NewGuid(); public Guid RequestId {get;set;} public Guid CitizenId {get;set;} public int Rating {get;set;} public string Comments {get;set;}=""; public DateTime CreatedAt {get;set;}=DateTime.UtcNow; }
public class PartnerOffer { public Guid Id {get;set;}=Guid.NewGuid(); public Guid OrganisationId {get;set;} public Guid CreatedBy {get;set;} public string ResourceCategory {get;set;}=""; public string Area {get;set;}=""; public int Quantity {get;set;} public string Notes {get;set;}=""; public string Status {get;set;}="Offered"; public DateTime CreatedAt {get;set;}=DateTime.UtcNow; }

// Member 03: Resource, Logistics and Partner Coordination
public class StockMovement
{
    public Guid Id {get;set;}=Guid.NewGuid(); public Guid ResourceId {get;set;}
    public string MovementType {get;set;}="Stock Received"; // Stock Received, Stock Reserved, Stock Dispatched, Stock Delivered, Stock Returned, Stock Adjusted, Stock Damaged, Stock Expired
    public int Quantity {get;set;} public Guid? ReferenceId {get;set;} public string Notes {get;set;}="";
    public Guid? PerformedBy {get;set;} public DateTime CreatedAt {get;set;}=DateTime.UtcNow;
}

public class DispatchRecord
{
    public Guid Id {get;set;}=Guid.NewGuid(); public Guid AllocationId {get;set;}
    public string VehicleId {get;set;}=""; public string AssignedDriver {get;set;}=""; public Guid? AssignedVolunteerId {get;set;}
    public string DepartureLocation {get;set;}=""; public string Destination {get;set;}="";
    public DateTime? DepartureTime {get;set;} public DateTime? EstimatedArrivalTime {get;set;} public DateTime? ActualArrivalTime {get;set;}
    public int DispatchedQuantity {get;set;} public int DeliveredQuantity {get;set;}
    public string DeliveryStatus {get;set;}="ReadyForDispatch"; // ReadyForDispatch, Dispatched, InTransit, Delivered, PartiallyDelivered, Failed, Cancelled, Completed
    public string DeliveryNotes {get;set;}=""; public DateTime CreatedAt {get;set;}=DateTime.UtcNow; public DateTime UpdatedAt {get;set;}=DateTime.UtcNow;
}

public class PartnerResourceRequest
{
    public Guid Id {get;set;}=Guid.NewGuid(); public Guid TargetOrganisationId {get;set;} public Guid RequestedByOrganisationId {get;set;}
    public Guid CreatedBy {get;set;} public string Category {get;set;}="Food"; public int Quantity {get;set;}
    public string Urgency {get;set;}="Medium"; public string Notes {get;set;}="";
    public string Status {get;set;}="Requested"; // Requested, Acknowledged, Fulfilled, Declined
    public DateTime CreatedAt {get;set;}=DateTime.UtcNow;
}

public class StockTransfer
{
    public Guid Id {get;set;}=Guid.NewGuid(); public Guid? PartnerOfferId {get;set;}
    public Guid FromOrganisationId {get;set;} public Guid ToOrganisationId {get;set;}
    public string Category {get;set;}="Food"; public string ResourceName {get;set;}=""; public int Quantity {get;set;}
    public string Status {get;set;}="Offered"; // Requested, Offered, Accepted, InTransit, Received, Cancelled
    public DateTime? SentAt {get;set;} public DateTime? ReceivedAt {get;set;}
    public Guid? ReceivedBy {get;set;} public string DiscrepancyNotes {get;set;}="";
    public Guid? TargetResourceId {get;set;} public DateTime CreatedAt {get;set;}=DateTime.UtcNow;
}

public class DeliveryVerification
{
    public Guid Id {get;set;}=Guid.NewGuid(); public Guid DispatchId {get;set;}
    public string VerificationToken {get;set;}=""; public string ShortCode {get;set;}="";
    public string QrCodeSvg {get;set;}="";
    public string Status {get;set;}="Pending"; // Pending, Verified, Expired, Invalidated
    public DateTime ExpiresAt {get;set;}=DateTime.UtcNow.AddDays(7);
    public DateTime? VerifiedAt {get;set;} public Guid? VerifiedBy {get;set;}
    public int DeliveredQuantityConfirmed {get;set;} public string RecipientNotes {get;set;}="";
    public DateTime CreatedAt {get;set;}=DateTime.UtcNow;
}

public class AnomalyInvestigation
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid RequestId { get; set; }

    [MaxLength(500)]
    public string Reason { get; set; } = "";

    [MaxLength(20)]
    public string Severity { get; set; } = "Medium";

    [MaxLength(30)]
    public string Status { get; set; } = "Open";

    public Guid? AssignedInvestigatorId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [Timestamp]
    public byte[] RowVersion { get; set; } = Array.Empty<byte>();
}
