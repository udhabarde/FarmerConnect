package com.example.farmersApp.controllers;

import com.example.farmersApp.dtos.UserInformationResponse;
import com.example.farmersApp.enums.Roles;
import com.example.farmersApp.services.UserProfileService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Optional;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final UserProfileService userProfileService;

    public UserController(UserProfileService userProfileService) {
        this.userProfileService = userProfileService;
    }

    /**
     * A buyer gets their own details (the emailId parameter is optional and, if sent, must be their own email).
     * An administrator looks a buyer up by emailId.
     */
    @GetMapping
    public ResponseEntity<UserInformationResponse> getUserInformation(
            @RequestParam(required = false) String emailId,
            @RequestAttribute("authenticatedUserId") String authenticatedUserId,
            @RequestAttribute("authenticatedUserRole") Roles role) {
        boolean emailGiven = emailId != null && !emailId.isBlank();

        if (role == Roles.ADMIN) {
            if (!emailGiven) {
                return ResponseEntity.badRequest().build();
            }
            return userProfileService.getUserInformationByEmail(emailId)
                    .map(ResponseEntity::ok)
                    .orElseGet(() -> ResponseEntity.notFound().build());
        }

        if (role != Roles.USER) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }

        Optional<UserInformationResponse> own = userProfileService.getUserInformationByUserId(authenticatedUserId);
        if (own.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        UserInformationResponse info = own.get();
        if (emailGiven && !emailId.trim().equalsIgnoreCase(info.emailId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        }
        return ResponseEntity.ok(info);
    }
}