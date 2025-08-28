import nock from 'nock';

// Block real external HTTP during tests; allow localhost for supertest
beforeAll(() => {
  nock.disableNetConnect();
  nock.enableNetConnect('127.0.0.1');
});

afterEach(() => {
  nock.cleanAll(); // remove all interceptors between tests
});

afterAll(() => {
  nock.enableNetConnect();
});
