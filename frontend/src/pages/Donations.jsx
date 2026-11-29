import CampaignManagement from './donations/CampaignManagement';
import { useState } from 'react';
import LegacyDonations from './LegacyDonations';
import './donations/donations.css';
import MakeDonation from './donations/MakeDonation';
import DonationRegister from './donations/DonationRegister';
import DonationAllocations from './donations/DonationAllocations';
import CampaignExpenditures from './donations/CampaignExpenditures';
import TransparencyReports from './donations/TransparencyReports';
import FraudInvestigation from './donations/FraudInvestigation';

export default function Donations({ user }) {
  const [activeTab, setActiveTab] = useState('campaigns');

  const isFundingOfficer =
    ['FundingOfficer', 'SystemAdministrator']
      .includes(user?.role);

  const isDonor =
    ['Donor', 'Citizen'].includes(user?.role);

  const tabs = [
    { id: 'campaigns', label: 'Campaigns' },
    ...(isFundingOfficer ? [{ id: 'manage', label: 'Manage Campaigns' }] : []),
    ...(isDonor ? [{ id: 'donate', label: 'Make a Donation' }] : []),
    { id: 'history', label: 'Donation History' },
    ...(isFundingOfficer ? [{ id: 'allocations', label: 'Fund Allocations' }] : []),
    ...(isFundingOfficer ? [{ id: 'expenses', label: 'Expenditures' }] : []),
    { id: 'reports', label: 'Transparency Reports' },
    ...(isFundingOfficer ? [{ id: 'fraud', label: 'Investigations' }] : [])
  ];

  return (
    <section>
      <h1>Donation Management</h1>

      <div className="member05-tabs">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={
              activeTab === tab.id
                ? 'btn primary'
                : 'btn outline'
            }
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'campaigns' &&
        <LegacyDonations user={user} />}

      {activeTab === 'manage' && isFundingOfficer &&
        <CampaignManagement />}

      {activeTab === 'donate' && isDonor &&
        <MakeDonation />}

      {activeTab === 'history' &&
        <DonationRegister user={user} />}

      {activeTab === 'allocations' && isFundingOfficer &&
        <DonationAllocations />}

      {activeTab === 'expenses' && isFundingOfficer &&
        <CampaignExpenditures />}

      {activeTab === 'reports' &&
        <TransparencyReports />}

      {activeTab === 'fraud' && isFundingOfficer &&
        <FraudInvestigation />}
    </section>
  );
}
