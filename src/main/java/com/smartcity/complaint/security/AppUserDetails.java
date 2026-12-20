package com.smartcity.complaint.security;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.userdetails.User;

import java.util.Collection;

public class AppUserDetails extends User {

    private final boolean active;

    public AppUserDetails(String username,
                          String password,
                          boolean enabled,
                          boolean active,
                          Collection<? extends GrantedAuthority> authorities) {
        super(username, password, enabled, true, true, true, authorities);
        this.active = active;
    }

    public boolean isActive() {
        return active;
    }
}
