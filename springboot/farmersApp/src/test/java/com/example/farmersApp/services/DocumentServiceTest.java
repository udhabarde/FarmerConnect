package com.example.farmersApp.services;

import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;

class DocumentServiceTest {

    private final MongoTemplate mongoTemplate = mock(MongoTemplate.class);
    private final DocumentService documentService = new DocumentService(mongoTemplate);

    @Test
    void acceptsRealPdfContent() {
        MockMultipartFile pdf = new MockMultipartFile("panDocument", "pan.pdf", "application/pdf",
                "%PDF-1.7 minimal".getBytes(StandardCharsets.US_ASCII));

        assertDoesNotThrow(() -> documentService.validate(pdf));
    }

    @Test
    void rejectsFileThatOnlyClaimsToBeAPdf() {
        MockMultipartFile fake = new MockMultipartFile("panDocument", "pan.pdf", "application/pdf",
                "this is plain text".getBytes(StandardCharsets.US_ASCII));

        assertThrows(IllegalArgumentException.class, () -> documentService.validate(fake));
        verifyNoInteractions(mongoTemplate);
    }

    @Test
    void rejectsNonPdfTypeAndExtension() {
        MockMultipartFile image = new MockMultipartFile("panDocument", "pan.png", "image/png",
                new byte[]{1, 2, 3});

        assertThrows(IllegalArgumentException.class, () -> documentService.validate(image));
    }

    @Test
    void rejectsEmptyFile() {
        MockMultipartFile empty = new MockMultipartFile("panDocument", "pan.pdf", "application/pdf", new byte[0]);

        assertThrows(IllegalArgumentException.class, () -> documentService.validate(empty));
    }
}
