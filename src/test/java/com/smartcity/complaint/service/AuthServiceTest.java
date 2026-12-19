package com.smartcity.complaint.service;

import com.smartcity.complaint.dto.LoginRequest;
import com.smartcity.complaint.dto.RegisterRequest;
import com.smartcity.complaint.exception.DuplicateResourceException;
import com.smartcity.complaint.repository.StateRepository;
import com.smartcity.complaint.repository.UserRepository;
import com.smartcity.complaint.security.JwtUtil;
import com.smartcity.complaint.util.CurrentUserUtil;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private StateRepository stateRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private AuthenticationManager authenticationManager;

    @Mock
    private JwtUtil jwtUtil;

    @Mock
    private CurrentUserUtil currentUserUtil;

    @InjectMocks
    private AuthService authService;

    @Test
    void registerRejectsDuplicateEmail() {
        RegisterRequest request = new RegisterRequest();
        request.setName("Demo Citizen");
        request.setEmail("Citizen@Demo.com");
        request.setPhone("9876543210");
        request.setPassword("Password123");
        request.setStateId(1L);

        when(userRepository.existsByEmail("citizen@demo.com")).thenReturn(true);

        assertThrows(DuplicateResourceException.class, () -> authService.register(request));
        verify(userRepository, never()).save(any());
    }

    @Test
    void loginFailsForDisabledUser() {
        LoginRequest request = new LoginRequest();
        request.setEmail("disabled@demo.com");
        request.setPassword("Password123");

        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
                .thenThrow(new DisabledException("User is disabled"));

        assertThrows(DisabledException.class, () -> authService.login(request));
        verify(jwtUtil, never()).generateToken(any());
    }
}
