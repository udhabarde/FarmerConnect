package com.example.farmersApp.dtos;

public record FarmerProfileResponse(
        String userId,
        String role,
        String panNumber,
        String emailId,
        String phoneNumber,
        String addressLine1,
        String addressLine2,
        String state,
        String city,
        String pincode) {
}
