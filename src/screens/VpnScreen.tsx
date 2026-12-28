import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  CloudOff,
  ExternalLink,
  Gauge,
  Layers,
  LayoutGrid,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import {
  COUNTRY_PRESETS,
  VPN_DIRECTORY,
  type CountryPreset,
  type PublicProxyItem,
  type VpnServer,
} from '../shared/catalog';
import {
  GlowCard,
  NeonOutlinedButton,
  NeonPrimaryButton,
  NeonSwitch,
  SectionHeader,
} from '../components/BidnexComponents';
import { ModalShell } from '../components/BidnexDialogs';

export function VpnScreen({
  vpnServers,
  publicProxies,
  isLoadingPublicProxies,
  publicProxyError,
  onAddServer,
  onToggleConnectServer,
  onApplyServerToAllProfiles,
  onDeleteServer,
  onOpenOfficialUrl,
  onRefreshPublicProxies,
  onTestPublicProxy,
  onApplyPublicProxy,
}: {
  vpnServers: VpnServer[];
  publicProxies: PublicProxyItem[];
  isLoadingPublicProxies: boolean;
  publicProxyError: string | null;
  onAddServer: (
    name: string,
    host: string,
    port: number,
    protocol: string,
    country: CountryPreset,
    notes: string
  ) => void;
  onToggleConnectServer: (server: VpnServer) => void;
  onApplyServerToAllProfiles: (server: VpnServer) => void;
  onDeleteServer: (server: VpnServer) => void;
  onOpenOfficialUrl: (url: string) => void;
  onRefreshPublicProxies: () => void;
  onTestPublicProxy: (item: PublicProxyItem) => void;
  onApplyPublicProxy: (item: PublicProxyItem) => void;
}) {
  const [showAddServerDialog, setShowAddServerDialog] = useState(false);
  const [expandPublicProxyList, setExpandPublicProxyList] = useState(false);

  return (
    <div className="space-y-3 px-3.5 py-3">
      {/* Top VPN Server Card */}
      {vpnServers.length === 0 ? (
        <GlowCard highlighted className="p-5">
          <div className="flex flex-col items-center text-center">
            <CloudOff className="h-[52px] w-[52px] text-[#15F559]" />
            <h1 className="font-display mt-2.5 text-[18px] font-bold text-[#F0FDF4]">
              No VPN Server Configured
            </h1>
            <p className="mt-1.5 max-w-md text-[12px] leading-[1.45] text-[#9BB8A5]">
              Currently, no VPN server is added in the app. You can use the free VPN providers below or add your own server from settings.
            </p>
            <div className="mt-3.5">
              <NeonOutlinedButton
                variant="emerald"
                icon={<Plus className="h-4 w-4" />}
                onClick={() => setShowAddServerDialog(true)}
              >
                Add VPN Server
              </NeonOutlinedButton>
            </div>
          </div>
        </GlowCard>
      ) : (
        <GlowCard highlighted>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-[#15F559]" />
              <h1 className="font-display text-[15px] font-bold text-[#F0FDF4]">
                Configured Servers ({vpnServers.length})
              </h1>
            </div>
            <NeonOutlinedButton
              variant="emerald"
              icon={<Plus className="h-4 w-4" />}
              onClick={() => setShowAddServerDialog(true)}
              className="min-h-[38px] px-3 py-1.5 text-xs"
            >
              Add
            </NeonOutlinedButton>
          </div>

          <div className="mt-3 space-y-2">
            {vpnServers.map((server) => (
              <div
                key={server.id}
                className={`flex items-center gap-2 rounded-xl border bg-[#08110B] p-2.5 ${
                  server.isConnected ? 'border-[#15F559]' : 'border-[#1C3C26]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="font-display truncate text-[13.5px] font-bold text-[#F0FDF4]">
                    {server.flagEmoji} {server.name}
                  </p>
                  <p className="font-mono-code truncate text-[10.5px] text-[#15F559]">
                    {server.protocol}://{server.host}:{server.port}
                    {server.latencyMs > 0 ? ` • ${server.latencyMs}ms` : ''}
                  </p>
                  {server.notes && (
                    <p className="truncate text-[10.5px] text-[#9BB8A5]">{server.notes}</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onApplyServerToAllProfiles(server)}
                  aria-label={`Apply ${server.name} to all profiles`}
                  title="Apply to all profiles"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#1AD6FF] hover:bg-[#0B2732]"
                >
                  <Users className="h-4 w-4" />
                </button>

                <NeonSwitch
                  checked={server.isConnected}
                  onChange={() => onToggleConnectServer(server)}
                  ariaLabel={`Toggle gateway ${server.name}`}
                />

                <button
                  type="button"
                  onClick={() => onDeleteServer(server)}
                  aria-label={`Delete ${server.name}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#FF4D5E] hover:bg-[#2D1016]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </GlowCard>
      )}

      {/* FREE VPN DIRECTORY */}
      <SectionHeader
        title="FREE VPN DIRECTORY"
        icon={<LayoutGrid className="h-4 w-4" />}
        trailing={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1C3C26] bg-[#0C1810] px-2.5 py-1 font-mono-code text-[10px] text-[#F0FDF4]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#15F559]" />
            Official Providers
          </span>
        }
      />

      <div className="space-y-2.5">
        {VPN_DIRECTORY.map((provider) => (
          <div
            key={provider.name}
            className="flex items-center gap-3 rounded-[14px] border border-[#1C3C26] bg-[#0C1810] px-3 py-2.5"
          >
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] font-display text-sm font-extrabold"
              style={{
                backgroundColor: `${provider.badgeColorHex}33`,
                color: provider.badgeColorHex,
              }}
            >
              {provider.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-display truncate text-[14.5px] font-bold text-[#F0FDF4]">
                {provider.name}
              </p>
              <p className="truncate text-[11.5px] text-[#9BB8A5]">{provider.description}</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenOfficialUrl(provider.officialUrl)}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#15F559]/65 bg-[#0D2E18] px-2.5 py-1.5 font-mono-code text-[10px] font-bold text-[#F0FDF4] hover:bg-[#15F559]/20"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#15F559]" />
              <span>Official</span>
            </button>
          </div>
        ))}
      </div>

      {/* FREE PROXY LIST */}
      <div className="pt-1">
        <SectionHeader
          title="FREE PROXY LIST"
          icon={<Layers className="h-4 w-4" />}
          trailing={
            <button
              type="button"
              onClick={() => {
                setExpandPublicProxyList(true);
                onRefreshPublicProxies();
              }}
              className="inline-flex items-center gap-1 rounded-full border border-[#15F559]/70 bg-[#0D2E18] px-2.5 py-1 font-mono-code text-[10px] font-bold text-[#F0FDF4] hover:bg-[#15F559]/20"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 text-[#15F559] ${
                  isLoadingPublicProxies ? 'animate-spin' : ''
                }`}
              />
              <span>Refresh List</span>
            </button>
          }
        />

        <button
          type="button"
          onClick={() => {
            const next = !expandPublicProxyList;
            setExpandPublicProxyList(next);
            if (next && publicProxies.length === 0 && !isLoadingPublicProxies) {
              onRefreshPublicProxies();
            }
          }}
          className="mt-1.5 flex w-full items-center justify-between rounded-[14px] border border-[#1C3C26] bg-[#0C1810] px-3.5 py-3 text-left hover:border-[#19C951]"
        >
          <div>
            <p className="font-display text-[13.5px] font-bold text-[#F0FDF4]">
              Public Proxy Feed ({publicProxies.length})
            </p>
            <p className="text-[11px] text-[#9BB8A5]">
              Tap to fetch &amp; test public HTTP/SOCKS proxies and assign to a profile
            </p>
          </div>
          {expandPublicProxyList ? (
            <ChevronUp className="h-5 w-5 text-[#15F559]" />
          ) : (
            <ChevronDown className="h-5 w-5 text-[#9BB8A5]" />
          )}
        </button>

        {expandPublicProxyList && (
          <div className="mt-2 space-y-2">
            {isLoadingPublicProxies && (
              <GlowCard className="flex items-center justify-center gap-2 py-5">
                <Loader2 className="h-5 w-5 animate-spin text-[#15F559]" />
                <span className="text-xs text-[#9BB8A5]">Fetching live public proxy feeds...</span>
              </GlowCard>
            )}

            {publicProxyError && !isLoadingPublicProxies && (
              <GlowCard className="border-[#FF4D5E]/50 p-3">
                <p className="font-mono-code text-xs text-[#FF4D5E]">{publicProxyError}</p>
              </GlowCard>
            )}

            {!isLoadingPublicProxies &&
              publicProxies.map((item) => (
                <div
                  key={`${item.host}:${item.port}`}
                  className="flex items-center gap-2 rounded-xl border border-[#1C3C26] bg-[#0C1810] px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-mono-code truncate text-xs font-bold text-[#F0FDF4]">
                      {item.host}:{item.port}
                    </p>
                    <p
                      className={`text-[11px] ${
                        item.status === 'LIVE'
                          ? 'text-[#15F559]'
                          : item.status === 'DEAD'
                          ? 'text-[#FF4D5E]'
                          : 'text-[#9BB8A5]'
                      }`}
                    >
                      {item.protocol} • {item.country}
                      {item.latencyMs > 0 ? ` • ${item.latencyMs}ms` : ''} • {item.status}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onTestPublicProxy(item)}
                    aria-label={`Test proxy ${item.host}:${item.port}`}
                    title="Test proxy exit IP"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#1AD6FF] hover:bg-[#0B2732]"
                  >
                    <Gauge className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onApplyPublicProxy(item)}
                    className="font-mono-code rounded-full border border-[#15F559]/70 bg-[#0D2E18] px-2.5 py-1.5 text-[10.5px] font-bold text-[#15F559] hover:bg-[#15F559]/20"
                  >
                    Assign
                  </button>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* Add VPN Server Modal */}
      {showAddServerDialog && (
        <AddVpnServerDialog
          onDismiss={() => setShowAddServerDialog(false)}
          onConfirm={(name, host, port, protocol, country, notes) => {
            onAddServer(name, host, port, protocol, country, notes);
            setShowAddServerDialog(false);
          }}
        />
      )}
    </div>
  );
}

function AddVpnServerDialog({
  onDismiss,
  onConfirm,
}: {
  onDismiss: () => void;
  onConfirm: (
    name: string,
    host: string,
    port: number,
    protocol: string,
    country: CountryPreset,
    notes: string
  ) => void;
}) {
  const [name, setName] = useState('');
  const [host, setHost] = useState('');
  const [portStr, setPortStr] = useState('8080');
  const [protocol, setProtocol] = useState('HTTP');
  const [countryCode, setCountryCode] = useState(COUNTRY_PRESETS[0].code);
  const [notes, setNotes] = useState('');

  const selectedCountry =
    COUNTRY_PRESETS.find((c) => c.code === countryCode) ?? COUNTRY_PRESETS[0];

  const handleSave = () => {
    const port = Number(portStr);
    onConfirm(name, host, Number.isFinite(port) ? port : 8080, protocol, selectedCountry, notes);
  };

  return (
    <ModalShell
      title="Add VPN / Proxy Server"
      onClose={onDismiss}
      footer={
        <>
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[#9BB8A5] hover:bg-[#102216]"
          >
            Cancel
          </button>
          <NeonPrimaryButton onClick={handleSave}>Save Server</NeonPrimaryButton>
        </>
      }
    >
      <div className="space-y-2.5">
        <div>
          <label htmlFor="vpn-name" className="mb-1 block text-xs text-[#9BB8A5]">
            Server Label
          </label>
          <input
            id="vpn-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="US Residential Gateway"
            className="w-full rounded-xl border border-[#1C3C26] bg-[#0C1810] px-3 py-2 text-sm text-[#F0FDF4] placeholder-[#6B8574] outline-none focus:border-[#15F559]"
          />
        </div>
        <div>
          <label htmlFor="vpn-host" className="mb-1 block text-xs text-[#9BB8A5]">
            Host / IP
          </label>
          <input
            id="vpn-host"
            type="text"
            value={host}
            onChange={(e) => setHost(e.target.value)}
            placeholder="proxy.example.net"
            className="font-mono-code w-full rounded-xl border border-[#1C3C26] bg-[#0C1810] px-3 py-2 text-xs text-[#F0FDF4] placeholder-[#6B8574] outline-none focus:border-[#15F559]"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="vpn-port" className="mb-1 block text-xs text-[#9BB8A5]">
              Port
            </label>
            <input
              id="vpn-port"
              type="text"
              value={portStr}
              onChange={(e) => setPortStr(e.target.value.replace(/\D/g, ''))}
              className="font-mono-code w-full rounded-xl border border-[#1C3C26] bg-[#0C1810] px-3 py-2 text-xs text-[#F0FDF4] outline-none focus:border-[#15F559]"
            />
          </div>
          <div>
            <label htmlFor="vpn-proto" className="mb-1 block text-xs text-[#9BB8A5]">
              Protocol
            </label>
            <select
              id="vpn-proto"
              value={protocol}
              onChange={(e) => setProtocol(e.target.value)}
              className="w-full rounded-xl border border-[#1C3C26] bg-[#0C1810] px-3 py-2 text-xs text-[#F0FDF4] outline-none focus:border-[#15F559]"
            >
              <option value="HTTP">HTTP</option>
              <option value="HTTPS">HTTPS</option>
              <option value="SOCKS5">SOCKS5</option>
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="vpn-country" className="mb-1 block text-xs text-[#9BB8A5]">
            Country
          </label>
          <select
            id="vpn-country"
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
            className="w-full rounded-xl border border-[#1C3C26] bg-[#0C1810] px-3 py-2 text-xs text-[#F0FDF4] outline-none focus:border-[#15F559]"
          >
            {COUNTRY_PRESETS.map((c) => (
              <option key={c.code} value={c.code}>
                {c.flag} {c.name} ({c.code})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="vpn-notes" className="mb-1 block text-xs text-[#9BB8A5]">
            Notes (optional)
          </label>
          <input
            id="vpn-notes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Dedicated exit node"
            className="w-full rounded-xl border border-[#1C3C26] bg-[#0C1810] px-3 py-2 text-xs text-[#F0FDF4] placeholder-[#6B8574] outline-none focus:border-[#15F559]"
          />
        </div>
      </div>
    </ModalShell>
  );
}
