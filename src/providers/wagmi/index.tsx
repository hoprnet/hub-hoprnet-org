import { useEffect } from 'react';
import Updater from './updater';

// Store
import { useAppDispatch } from '../../store';
import { web3Actions } from '../../store/slices/web3';

// wagmi
import { gnosis, localhost } from 'wagmi/chains';
import { WagmiProvider, createConfig, fallback, unstable_connector } from 'wagmi';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

//wagmi connectors
import { createWalletClient, custom, publicActions } from 'viem';
import { injected, walletConnect, safe } from 'wagmi/connectors';
import { VITE_WALLET_CONNECT_PROJECT_ID } from '../../../config';
import { http } from 'wagmi';

// No way to tell what the ethereum request can be so has to be any
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type EthereumProvider = { request(...args: any): Promise<any> };
type WindowWithEthereum = { ethereum: EthereumProvider };

const walletIsInBrowser =
  typeof window !== 'undefined' && typeof (window as unknown as WindowWithEthereum).ethereum !== 'undefined';

const config = createConfig({
  chains: [gnosis],
  connectors: [
    injected(),
    walletConnect({
      projectId: VITE_WALLET_CONNECT_PROJECT_ID,
    }),
    // Only usable when the hub is opened as a Safe App
    safe({
      allowedDomains: [/^https:\/\/app\.safe\.global$/],
      // the default 10ms is too short for Safe{Wallet} to answer
      unstable_getInfoTimeout: 2000,
    }),
  ],
  transports: {
    [gnosis.id]: fallback([
      unstable_connector(injected),
      http('https://rpc.gnosischain.com/'),
      http('https://gnosis-rpc.publicnode.com/'),
    ], {
      rank: false,
      retryCount: 3,
    }),
  },
});

const queryClient = new QueryClient();

export default function WagmiProviderContainer(props: React.PropsWithChildren) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(web3Actions.setWalletPresent(walletIsInBrowser));
  }, [walletIsInBrowser]);

  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        {props.children}
        <Updater />
      </QueryClientProvider>
    </WagmiProvider>
  );
}
