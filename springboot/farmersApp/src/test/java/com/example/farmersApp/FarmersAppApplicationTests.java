package com.example.farmersApp;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.boot.test.context.SpringBootTest;

// Needs pg1, masterDb and MongoDB to be running (see springboot/README.md), so it only runs when asked:
//   RUN_INTEGRATION_TESTS=true ./mvnw test
@SpringBootTest
@EnabledIfEnvironmentVariable(named = "RUN_INTEGRATION_TESTS", matches = "true")
class FarmersAppApplicationTests {

	@Test
	void contextLoads() {
	}

}
