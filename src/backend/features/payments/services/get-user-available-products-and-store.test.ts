import { PaymentsModule, UserAvailableProducts } from '@internxt/drive-desktop-core/build/backend';
import { partialSpyOn, call, deepMocked } from '../../../../../tests/vitest/utils.helper';
import * as areProductsEqualModule from './are-products-equal';
import configStore from '../../../../apps/main/config';
import eventBus from '../../../../apps/main/event-bus';
import { getUserAvailableProductsAndStore } from './get-user-available-products-and-store';
import * as getCredentialsModule from '../../../../apps/main/auth/get-credentials';

vi.mock(import('../../../../apps/main/app-info/app-info'));
vi.mock(import('../../../../apps/main/auth/handlers'));

const fetchedProducts: UserAvailableProducts = {
  antivirus: true,
  backups: true,
  cleaner: false,
  mail: false,
  vpn: false,
};

describe('getUserAvailableProductsAndStore', () => {
  const getUserAvailableProductsMock = deepMocked(PaymentsModule.getUserAvailableProducts);
  const configGetMock = partialSpyOn(configStore, 'get');
  const configSetMock = partialSpyOn(configStore, 'set');
  const areProductsEqualMock = partialSpyOn(areProductsEqualModule, 'areProductsEqual');
  const eventBusEmitMock = partialSpyOn(eventBus, 'emit');
  const getCredentialsMock = partialSpyOn(getCredentialsModule, 'getCredentials');

  beforeEach(() => {
    getCredentialsMock.mockReturnValue({ newToken: 'fake-token', mnemonic: 'fake-mnemonic' });
  });

  it('should not store or emit when API returns undefined', async () => {
    getUserAvailableProductsMock.mockResolvedValue(undefined);

    await getUserAvailableProductsAndStore();

    expect(configSetMock).not.toHaveBeenCalled();
    expect(eventBusEmitMock).not.toHaveBeenCalled();
  });

  it('should not store or emit when products are equal', async () => {
    getUserAvailableProductsMock.mockResolvedValue(fetchedProducts);
    areProductsEqualMock.mockReturnValue(true);

    await getUserAvailableProductsAndStore();

    expect(configSetMock).not.toHaveBeenCalled();
    expect(eventBusEmitMock).not.toHaveBeenCalled();
  });

  it('should store and emit when products differ', async () => {
    const currentUser = { uuid: 'user-1', userId: 'user-1' };
    configGetMock.mockImplementation((key: string) => {
      if (key === 'userData') return currentUser;
      if (key === 'savedConfigs') return {};
      return undefined;
    });
    getUserAvailableProductsMock.mockResolvedValue(fetchedProducts);
    areProductsEqualMock.mockReturnValue(false);

    await getUserAvailableProductsAndStore();

    expect(configSetMock).toHaveBeenCalledWith('availableUserProducts', fetchedProducts);
    call(eventBusEmitMock).toStrictEqual(['USER_AVAILABLE_PRODUCTS_UPDATED', fetchedProducts]);
  });

  it('should compare fetched products against stored products', async () => {
    const storedProducts: UserAvailableProducts = {
      antivirus: false,
      backups: false,
      cleaner: false,
      mail: false,
      vpn: false,
    };
    configGetMock.mockReturnValue(storedProducts);
    getUserAvailableProductsMock.mockResolvedValue(fetchedProducts);
    areProductsEqualMock.mockReturnValue(false);

    await getUserAvailableProductsAndStore();

    call(areProductsEqualMock).toStrictEqual({
      stored: storedProducts,
      fetched: fetchedProducts,
    });
  });
});
