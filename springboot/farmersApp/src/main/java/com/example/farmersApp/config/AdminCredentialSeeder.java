package com.example.farmersApp.config;

import com.example.farmersApp.enums.Roles;
import com.example.farmersApp.master.models.UserCredentials;
import com.example.farmersApp.master.repositories.UserCredentialsRepository;
import com.example.farmersApp.utils.PasswordUtil;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class AdminCredentialSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminCredentialSeeder.class);

    private final UserCredentialsRepository userCredentialsRepository;
    private final String adminUserId;
    private final String adminPassword;

    public AdminCredentialSeeder(UserCredentialsRepository userCredentialsRepository,
                                 @Value("${admin.default.userid:admin}") String adminUserId,
                                 @Value("${admin.default.password:admin123}") String adminPassword) {
        this.userCredentialsRepository = userCredentialsRepository;
        this.adminUserId = adminUserId;
        this.adminPassword = adminPassword;
    }

    @Override
    @Transactional(transactionManager = "masterTransactionManager")
    public void run(ApplicationArguments args) {
        if (!userCredentialsRepository.existsById(adminUserId)) {
            userCredentialsRepository.save(UserCredentials.builder()
                    .userId(adminUserId)
                    .password(PasswordUtil.hash(adminPassword))
                    .role(Roles.ADMIN)
                    .isActive(true)
                    .build());
            log.info("Seeded default admin account with userId={}", adminUserId);
        }
    }
}
