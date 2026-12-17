import { StateService } from '@doist/ui-extensions-server'

import { HttpModule } from '@nestjs/axios'
import { Test } from '@nestjs/testing'
import { getRepositoryToken } from '@nestjs/typeorm'
import { Auth } from 'googleapis'
import { of } from 'rxjs'

import { User } from '../entities/user.entity'

import { GoogleSheetsService, TokenInfo } from './google-sheets.service'
import { UserDatabaseService } from './user-database.service'

import type { AxiosResponse } from 'axios'

describe('GoogleSheetsService', () => {
    let target: GoogleSheetsService

    beforeEach(async () => {
        const moduleRef = await Test.createTestingModule({
            imports: [HttpModule],
            providers: [
                GoogleSheetsService,
                UserDatabaseService,
                StateService,
                { provide: getRepositoryToken(User), useFactory: jest.fn() },
            ],
        }).compile()

        target = await moduleRef.resolve(GoogleSheetsService)
    })

    describe('getAuthorizationUrl', () => {
        it('returns the correct url', async () => {
            jest.spyOn(target['stateService'], 'createState').mockResolvedValue('state')

            expect(await target.getAuthorizationUrl(1)).toEqual(
                'https://accounts.google.com/o/oauth2/v2/auth?scope=https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fuserinfo.profile%20https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fuserinfo.email%20https%3A%2F%2Fwww.googleapis.com%2Fauth%2Fspreadsheets&state=state&access_type=offline&prompt=consent&response_type=code&client_id=lskdfjsldkfjs&redirect_uri=https%3A%2F%2Ftodoist-test.todoist.net%2Fauth',
            )
        })
    })

    describe('isAuthenticated', () => {
        it('returns true if the user is authenticated', async () => {
            jest.spyOn(target['dbService'], 'getUser').mockResolvedValue({
                authToken: 'token',
            } as User)

            expect(await target.isAuthenticated(1)).toBe(true)
        })

        it('returns false if the user is not authenticated', async () => {
            jest.spyOn(target['dbService'], 'getUser').mockResolvedValue(undefined)

            expect(await target.isAuthenticated(1)).toBe(false)
        })
    })

    describe('hasValidToken', () => {
        it('returns true if the token is valid', async () => {
            jest.spyOn(target['httpService'], 'get').mockReturnValue(
                of({
                    data: {
                        scope: 'https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/spreadsheets',
                    },
                } as AxiosResponse<TokenInfo>),
            )

            expect(await target.hasValidToken('token')).toBe(true)
        })

        it('returns false if the token is not valid', async () => {
            jest.spyOn(target['httpService'], 'get').mockReturnValue(
                of({
                    data: {
                        scope: 'https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email',
                    },
                } as AxiosResponse<TokenInfo>),
            )

            expect(await target.hasValidToken('token')).toBe(false)
        })
    })

    describe('refreshToken', () => {
        function mockRequestHeaders(headers: Record<string, string>) {
            jest.spyOn(Auth.OAuth2Client.prototype, 'getRequestHeaders').mockResolvedValue(headers)
        }

        afterEach(() => {
            jest.restoreAllMocks()
        })

        it('returns the bearer token from the refreshed request headers', async () => {
            mockRequestHeaders({ Authorization: 'Bearer new-access-token' })

            expect(await target.refreshToken('refresh-token')).toEqual({
                accessToken: 'new-access-token',
                expiresAt: undefined,
                refreshToken: undefined,
            })
        })

        it('returns undefined without an Authorization header', async () => {
            mockRequestHeaders({})

            expect(await target.refreshToken('refresh-token')).toBeUndefined()
        })

        it('returns undefined for a non-Bearer Authorization header', async () => {
            mockRequestHeaders({ Authorization: 'Basic abc123' })

            expect(await target.refreshToken('refresh-token')).toBeUndefined()
        })
    })
})
