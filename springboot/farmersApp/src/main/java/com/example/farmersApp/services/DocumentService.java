package com.example.farmersApp.services;

import com.example.farmersApp.mongo.DocumentFile;
import org.bson.types.Binary;
import org.bson.types.ObjectId;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
public class DocumentService {

    private static final long MAX_FILE_SIZE = 3 * 1024 * 1024; // 3 MB
    private static final String ALLOWED_CONTENT_TYPE = "application/pdf";
    private static final byte[] PDF_SIGNATURE = "%PDF-".getBytes(StandardCharsets.US_ASCII);

    private final MongoTemplate mongoTemplate;

    public DocumentService(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    /**
     * Throws IllegalArgumentException when the upload is not an acceptable PDF. Callers validate every
     * file first so nothing is written to MongoDB when one of several uploads is bad.
     */
    public void validate(MultipartFile file) {
        readAndValidate(file);
    }

    public String saveDocument(MultipartFile file, String requestId, String type) {
        byte[] fileBytes = readAndValidate(file);

        // Store with standardized filename: {requestId}_{type}.pdf
        String storedFilename = requestId + "_" + type + ".pdf";

        DocumentFile documentFile = DocumentFile.builder()
                .requestId(String.valueOf(requestId))
                .type(type)
                .originalFilename(storedFilename)
                .contentType(ALLOWED_CONTENT_TYPE)
                .size(fileBytes.length)
                .data(new Binary(fileBytes))
                .uploadedAt(new Date())
                .build();

        DocumentFile saved = mongoTemplate.save(documentFile);
        return saved.getId();
    }

    public Optional<DocumentFile> getDocumentById(String documentId) {
        if (documentId == null || !ObjectId.isValid(documentId)) {
            return Optional.empty();
        }
        DocumentFile doc = mongoTemplate.findById(new ObjectId(documentId), DocumentFile.class);
        return Optional.ofNullable(doc);
    }

    /**
     * Find documents by request ID and type ("PAN" or "BANK"), newest first. The filter runs in MongoDB
     * instead of loading every stored PDF into memory.
     */
    public List<DocumentFile> getDocumentsByRequestIdAndType(String requestId, String type) {
        Query query = new Query(Criteria.where("requestId").is(requestId).and("type").is(type))
                .with(Sort.by(Sort.Direction.DESC, "uploadedAt"));
        return mongoTemplate.find(query, DocumentFile.class);
    }

    public void updateDocumentRequestId(String documentId, String requestId) {
        Optional<DocumentFile> existing = getDocumentById(documentId);
        existing.ifPresent(doc -> {
            doc.setRequestId(requestId);
            // Update the stored filename to reflect the new request ID
            String storedFilename = requestId + "_" + doc.getType() + ".pdf";
            doc.setOriginalFilename(storedFilename);
            mongoTemplate.save(doc);
        });
    }

    /** Removes a stored document; used to clean up when a registration fails after its upload. */
    public void deleteDocument(String documentId) {
        if (documentId == null || !ObjectId.isValid(documentId)) {
            return;
        }
        mongoTemplate.remove(new Query(Criteria.where("_id").is(new ObjectId(documentId))), DocumentFile.class);
    }

    private byte[] readAndValidate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("File must not be empty");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException("File size must not exceed 3 MB");
        }

        String filename = file.getOriginalFilename();
        boolean pdfContentType = ALLOWED_CONTENT_TYPE.equalsIgnoreCase(file.getContentType());
        boolean pdfExtension = filename != null && filename.toLowerCase(Locale.ROOT).endsWith(".pdf");
        if (!pdfContentType && !pdfExtension) {
            throw new IllegalArgumentException("Only PDF files are allowed");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new IllegalArgumentException("Could not read the uploaded file", e);
        }

        if (!startsWithPdfSignature(bytes)) {
            throw new IllegalArgumentException("The uploaded file is not a valid PDF");
        }
        return bytes;
    }

    private static boolean startsWithPdfSignature(byte[] bytes) {
        if (bytes.length < PDF_SIGNATURE.length) {
            return false;
        }
        for (int i = 0; i < PDF_SIGNATURE.length; i++) {
            if (bytes[i] != PDF_SIGNATURE[i]) {
                return false;
            }
        }
        return true;
    }
}
