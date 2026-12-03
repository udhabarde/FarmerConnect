package com.example.farmersApp.controllers;

import com.example.farmersApp.dtos.AdminLoginRequest;
import com.example.farmersApp.dtos.AdminLoginResponse;
import com.example.farmersApp.dtos.RequestDecisionDto;
import com.example.farmersApp.dtos.RequestDecisionResponse;
import com.example.farmersApp.models.Registration;
import com.example.farmersApp.mongo.DocumentFile;
import com.example.farmersApp.services.AdminAuthService;
import com.example.farmersApp.services.AdminRequestService;
import com.example.farmersApp.services.DocumentService;
import com.example.farmersApp.services.RequestService;
import org.bson.types.Binary;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Everything under /api/v1/admin/** requires an ADMIN session (see AdminAuthInterceptor), except /login.
 */
@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {

    private static final Set<String> DOCUMENT_TYPES = Set.of("PAN", "BANK");

    private final AdminAuthService adminAuthService;
    private final AdminRequestService adminRequestService;
    private final RequestService requestService;
    private final DocumentService documentService;

    public AdminController(AdminAuthService adminAuthService,
                           AdminRequestService adminRequestService,
                           RequestService requestService,
                           DocumentService documentService) {
        this.adminAuthService = adminAuthService;
        this.adminRequestService = adminRequestService;
        this.requestService = requestService;
        this.documentService = documentService;
    }

    @PostMapping("/login")
    public ResponseEntity<AdminLoginResponse> login(@RequestBody(required = false) AdminLoginRequest request) {
        AdminLoginResponse response = adminAuthService.login(request);
        HttpStatus status = response.isSuccess() ? HttpStatus.OK : HttpStatus.UNAUTHORIZED;
        return new ResponseEntity<>(response, status);
    }

    @PostMapping("/requests/decision")
    public ResponseEntity<RequestDecisionResponse> decide(@RequestBody RequestDecisionDto decision) {
        RequestDecisionResponse response = adminRequestService.decide(decision);
        HttpStatus status = response.isSuccess() ? HttpStatus.OK : HttpStatus.BAD_REQUEST;
        return new ResponseEntity<>(response, status);
    }

    @GetMapping("/requests")
    public ResponseEntity<List<Registration>> allRequests() {
        return ResponseEntity.ok(requestService.getAllRegistrations());
    }

    @GetMapping("/requests/pending")
    public ResponseEntity<List<Registration>> pendingVerifiedRequests() {
        return ResponseEntity.ok(requestService.getPendingRequests());
    }

    @GetMapping("/requests/{id}")
    public ResponseEntity<Registration> requestById(@PathVariable Long id) {
        return ResponseEntity.ok(requestService.getRegistrationById(id));
    }

    @DeleteMapping("/requests/{id}")
    public ResponseEntity<Void> deleteRequest(@PathVariable Long id) {
        requestService.deleteRegistration(id);
        return ResponseEntity.noContent().build();
    }

    /**
     * Download a document (PAN or BANK) by request ID.
     * Endpoint: GET /api/v1/admin/documents/{requestId}/{type}
     */
    @GetMapping("/documents/{requestId}/{type}")
    public ResponseEntity<byte[]> downloadDocument(@PathVariable Long requestId, @PathVariable String type) {
        String documentType = type.toUpperCase(Locale.ROOT);
        if (!DOCUMENT_TYPES.contains(documentType)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Document type must be PAN or BANK.");
        }

        List<DocumentFile> documents = documentService.getDocumentsByRequestIdAndType(
                String.valueOf(requestId), documentType);

        if (documents.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        DocumentFile doc = documents.get(0);
        Binary binary = doc.getData();
        if (binary == null || binary.getData() == null || binary.getData().length == 0) {
            return ResponseEntity.notFound().build();
        }

        String filename = doc.getOriginalFilename();
        if (filename == null || filename.isEmpty()) {
            filename = requestId + "_" + documentType + ".pdf";
        }

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .body(binary.getData());
    }
}
