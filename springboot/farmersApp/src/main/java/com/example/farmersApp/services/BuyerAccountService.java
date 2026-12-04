package com.example.farmersApp.services;

import com.example.farmersApp.enums.VerificationStatus;
import com.example.farmersApp.models.Registration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * Buyers have no documents for an admin to check: the OTP proves their phone number. So once the OTP is verified
 * their account is created straight away, with the password they chose while registering.
 */
@Service
public class BuyerAccountService {

    private static final Logger log = LoggerFactory.getLogger(BuyerAccountService.class);

    private final MasterProvisioningService masterProvisioningService;
    private final Pg1RegistrationStatusService pg1RegistrationStatusService;

    public BuyerAccountService(MasterProvisioningService masterProvisioningService,
                               Pg1RegistrationStatusService pg1RegistrationStatusService) {
        this.masterProvisioningService = masterProvisioningService;
        this.pg1RegistrationStatusService = pg1RegistrationStatusService;
    }

    /** @return the new user ID */
    public String activate(Registration registration) {
        MasterProvisioningService.ProvisionResult result = masterProvisioningService.provisionApprovedUser(registration);

        try {
            pg1RegistrationStatusService.updateStatus(registration.getRequestId(), VerificationStatus.APPROVED,
                    "Buyer account created after OTP verification.");
        } catch (RuntimeException ex) {
            // pg1 and masterDb are separate databases, so this cannot be one transaction. The account exists, so
            // the buyer can log in; only the status in pg1 is behind.
            log.error("Buyer account {} was created but request {} could not be marked APPROVED in pg1",
                    result.userId(), registration.getRequestId(), ex);
        }
        return result.userId();
    }
}
