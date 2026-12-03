package com.example.farmersApp.services;

import com.example.farmersApp.enums.Roles;
import com.example.farmersApp.master.models.AppUser;
import com.example.farmersApp.master.models.UserCredentials;
import com.example.farmersApp.master.repositories.AddressRepository;
import com.example.farmersApp.master.repositories.AppUserRepository;
import com.example.farmersApp.master.repositories.ContactDetailsRepository;
import com.example.farmersApp.master.repositories.UserCredentialsRepository;
import com.example.farmersApp.utils.PasswordUtil;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminAuthServiceTest {

    @Mock
    private UserCredentialsRepository userCredentialsRepository;

    @Mock
    private AppUserRepository appUserRepository;

    @Mock
    private AdminSessionService adminSessionService;

    @Mock
    private ContactDetailsRepository contactDetailsRepository;

    @Mock
    private AddressRepository addressRepository;

    @InjectMocks
    private AdminAuthService adminAuthService;

    @Test
    void upgradesLegacyClearTextCredentialAfterSuccessfulLogin() {
        UserCredentials credentials = UserCredentials.builder()
                .userId("123456")
                .password("temporary-password")
                .role(Roles.FARMER)
                .isActive(true)
                .build();
        AppUser appUser = AppUser.builder()
                .userId("123456")
                .role(Roles.FARMER)
                .hashedPassword("temporary-password")
                .isActive(true)
                .build();
        when(userCredentialsRepository.findById("123456")).thenReturn(Optional.of(credentials));
        when(appUserRepository.findById("123456")).thenReturn(Optional.of(appUser));
        when(adminSessionService.createSession("123456", Roles.FARMER)).thenReturn("session-token");

        var response = adminAuthService.login("123456", "temporary-password");

        assertTrue(response.isSuccess());
        assertNotNull(response.getToken());
        assertTrue(PasswordUtil.matches("temporary-password", credentials.getPassword()));
        assertTrue(PasswordUtil.matches("temporary-password", appUser.getHashedPassword()));
        verify(userCredentialsRepository).save(any(UserCredentials.class));
        verify(appUserRepository).save(appUser);
    }

    @Test
    void changesPasswordWhenCurrentPasswordMatches() {
        UserCredentials credentials = UserCredentials.builder()
                .userId("123456")
                .password(PasswordUtil.hash("old-password"))
                .role(Roles.FARMER)
                .isActive(true)
                .build();
        AppUser appUser = AppUser.builder()
                .userId("123456")
                .role(Roles.FARMER)
                .hashedPassword(credentials.getPassword())
                .isActive(true)
                .build();
        when(userCredentialsRepository.findById("123456")).thenReturn(Optional.of(credentials));
        when(appUserRepository.findById("123456")).thenReturn(Optional.of(appUser));

        var response = adminAuthService.changePassword("123456", "old-password", "new-password-1");

        assertTrue(response.success());
        assertTrue(PasswordUtil.matches("new-password-1", credentials.getPassword()));
        assertTrue(PasswordUtil.matches("new-password-1", appUser.getHashedPassword()));
        verify(userCredentialsRepository).save(credentials);
        verify(appUserRepository).save(appUser);
    }

    @Test
    void refusesPasswordChangeWhenCurrentPasswordIsWrong() {
        UserCredentials credentials = UserCredentials.builder()
                .userId("123456")
                .password(PasswordUtil.hash("old-password"))
                .role(Roles.FARMER)
                .isActive(true)
                .build();
        when(userCredentialsRepository.findById("123456")).thenReturn(Optional.of(credentials));

        var response = adminAuthService.changePassword("123456", "wrong-password", "new-password-1");

        assertFalse(response.success());
        verify(userCredentialsRepository, never()).save(any(UserCredentials.class));
    }

    @Test
    void refusesTooShortNewPassword() {
        var response = adminAuthService.changePassword("123456", "old-password", "short");

        assertFalse(response.success());
        verify(userCredentialsRepository, never()).save(any(UserCredentials.class));
    }
}