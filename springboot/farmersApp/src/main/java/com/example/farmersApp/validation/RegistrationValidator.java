package com.example.farmersApp.validation;

import com.example.farmersApp.dtos.RegistrationRequest;

import java.util.Set;
import java.util.regex.Pattern;

/**
 * Server-side checks for the registration form. The React form applies the same rules so users see the
 * problem before submitting, but the API must not trust the client.
 */
public final class RegistrationValidator {

    private static final Pattern PAN = Pattern.compile("^[A-Z]{5}[0-9]{4}[A-Z]$");
    private static final Pattern IFSC = Pattern.compile("^[A-Z]{4}0[A-Z0-9]{6}$");
    private static final Pattern PINCODE = Pattern.compile("^[1-9][0-9]{5}$");
    private static final Pattern ACCOUNT_NUMBER = Pattern.compile("^[0-9]{9,18}$");
    private static final Pattern PHONE = Pattern.compile("^\\+?[0-9]{10,15}$");
    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");

    // ADMIN accounts can never be created through self registration.
    private static final Set<String> ALLOWED_ROLES = Set.of("FARMER", "USER", "DELIVERY");

    private static final int MIN_PASSWORD_LENGTH = 8;
    private static final int MAX_PASSWORD_LENGTH = 128;
    private static final int MAX_NAME_LENGTH = 100;
    private static final int MAX_TEXT_LENGTH = 200;

    private RegistrationValidator() {
    }

    /**
     * Expects a request on which normalize() has already been called.
     *
     * @return a message describing the first problem found, or null when the request is valid
     */
    public static String validate(RegistrationRequest request) {
        if (request == null) {
            return "Registration details are required.";
        }
        if (!ALLOWED_ROLES.contains(request.getRole())) {
            return "Role must be FARMER, USER or DELIVERY.";
        }
        if (request.registersAsBuyer()) {
            return validateBuyer(request);
        }
        if (isBlank(request.getFirstName()) || request.getFirstName().length() > MAX_NAME_LENGTH) {
            return "First name is required (maximum " + MAX_NAME_LENGTH + " characters).";
        }
        if (isBlank(request.getLastName()) || request.getLastName().length() > MAX_NAME_LENGTH) {
            return "Last name is required (maximum " + MAX_NAME_LENGTH + " characters).";
        }
        if (isBlank(request.getPanNumber()) || !PAN.matcher(request.getPanNumber()).matches()) {
            return "PAN must be in the format ABCDE1234F.";
        }
        if (isBlank(request.getAdrcLine1()) || request.getAdrcLine1().length() > MAX_TEXT_LENGTH) {
            return "Address line 1 is required (maximum " + MAX_TEXT_LENGTH + " characters).";
        }
        if (request.getAdrcLine2() != null && request.getAdrcLine2().length() > MAX_TEXT_LENGTH) {
            return "Address line 2 must be " + MAX_TEXT_LENGTH + " characters or fewer.";
        }
        if (isBlank(request.getState()) || request.getState().length() > MAX_NAME_LENGTH) {
            return "State is required.";
        }
        if (isBlank(request.getCity()) || request.getCity().length() > MAX_NAME_LENGTH) {
            return "City is required.";
        }
        if (isBlank(request.getPincode()) || !PINCODE.matcher(request.getPincode()).matches()) {
            return "Pincode must be 6 digits.";
        }
        if (isBlank(request.getPhoneNumber()) || !PHONE.matcher(request.getPhoneNumber()).matches()) {
            return "Phone number must contain 10 to 15 digits (a leading + is allowed).";
        }
        if (isBlank(request.getEmailId()) || request.getEmailId().length() > MAX_TEXT_LENGTH
                || !EMAIL.matcher(request.getEmailId()).matches()) {
            return "A valid email address is required.";
        }
        if (isBlank(request.getAccountNumber()) || !ACCOUNT_NUMBER.matcher(request.getAccountNumber()).matches()) {
            return "Account number must be 9 to 18 digits.";
        }
        if (isBlank(request.getIfscCode()) || !IFSC.matcher(request.getIfscCode()).matches()) {
            return "IFSC code must be in the format ABCD0123456.";
        }
        return null;
    }

    // A buyer only needs a name, a phone number and a password.
    private static String validateBuyer(RegistrationRequest request) {
        if (isBlank(request.getFirstName()) || request.getFirstName().length() > MAX_NAME_LENGTH) {
            return "First name is required (maximum " + MAX_NAME_LENGTH + " characters).";
        }
        if (isBlank(request.getLastName()) || request.getLastName().length() > MAX_NAME_LENGTH) {
            return "Last name is required (maximum " + MAX_NAME_LENGTH + " characters).";
        }
        if (isBlank(request.getPhoneNumber()) || !PHONE.matcher(request.getPhoneNumber()).matches()) {
            return "Phone number must contain 10 to 15 digits (a leading + is allowed).";
        }
        String password = request.getPassword();
        if (password == null || password.length() < MIN_PASSWORD_LENGTH || password.length() > MAX_PASSWORD_LENGTH) {
            return "Password must be " + MIN_PASSWORD_LENGTH + " to " + MAX_PASSWORD_LENGTH + " characters long.";
        }
        return null;
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
