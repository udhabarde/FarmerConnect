package com.example.farmersApp.services;

import com.example.farmersApp.enums.OrderStatus;
import com.example.farmersApp.enums.PaymentStatus;
import com.example.farmersApp.enums.Roles;
import com.example.farmersApp.master.models.Address;
import com.example.farmersApp.master.models.AppUser;
import com.example.farmersApp.master.models.CartItem;
import com.example.farmersApp.master.models.CustomerOrder;
import com.example.farmersApp.master.models.CustomerOrderItem;
import com.example.farmersApp.master.models.Product;
import com.example.farmersApp.master.repositories.AppUserRepository;
import com.example.farmersApp.master.repositories.CartItemRepository;
import com.example.farmersApp.master.repositories.CustomerOrderItemRepository;
import com.example.farmersApp.master.repositories.CustomerOrderRepository;
import com.example.farmersApp.master.repositories.ProductRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CustomerOrderServiceTest {

    @Mock
    private AppUserRepository appUserRepository;

    @Mock
    private CartItemRepository cartItemRepository;

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CustomerOrderRepository customerOrderRepository;

    @Mock
    private CustomerOrderItemRepository customerOrderItemRepository;

    @InjectMocks
    private CustomerOrderService customerOrderService;

    @Test
    void placeOrderCreatesPayOnDeliveryOrderTakesStockAndClearsCart() {
        CartItem cartItem = cartItem(12L, "2.000");
        Product product = product(12L, "farmer-2", "5.000");
        when(appUserRepository.findById("buyer-1")).thenReturn(Optional.of(buyer()));
        when(cartItemRepository.findAllByBuyerUserIdForUpdate("buyer-1")).thenReturn(List.of(cartItem));
        when(productRepository.findAllByIdInOrderByIdForUpdate(List.of(12L))).thenReturn(List.of(product));
        saveOrdersWithIds(900L);
        when(customerOrderItemRepository.findAllByOrderIdOrderByIdAsc(900L)).thenReturn(List.of(orderItem(12L, "2.000")));

        var orders = customerOrderService.placeOrder("buyer-1");

        assertEquals(1, orders.size());
        var order = orders.get(0);
        assertEquals(900L, order.orderId());
        assertEquals("farmer-2", order.sellerUserId());
        assertEquals(OrderStatus.PLACED, order.status());
        assertEquals(PaymentStatus.PENDING_MANUAL, order.paymentStatus());
        assertNull(order.paymentAttemptId());
        assertEquals(new BigDecimal("40.00"), order.totalAmount());
        assertEquals("12 Main Road", order.shippingLine1());
        assertEquals("Pune", order.shippingCity());
        assertEquals(new BigDecimal("3.000"), product.getQuantity());
        verify(customerOrderItemRepository).saveAll(anyList());
        verify(productRepository).saveAll(anyList());
        verify(cartItemRepository).deleteAllByBuyerUserId("buyer-1");
    }

    @Test
    void placeOrderSplitsTheCartIntoOneOrderPerSeller() {
        Product tomato = product(12L, "farmer-2", "5.000");
        Product potato = product(13L, "farmer-3", "5.000");
        when(appUserRepository.findById("buyer-1")).thenReturn(Optional.of(buyer()));
        when(cartItemRepository.findAllByBuyerUserIdForUpdate("buyer-1"))
                .thenReturn(List.of(cartItem(12L, "1.000"), cartItem(13L, "1.000")));
        when(productRepository.findAllByIdInOrderByIdForUpdate(List.of(12L, 13L))).thenReturn(List.of(tomato, potato));
        saveOrdersWithIds(900L);

        var orders = customerOrderService.placeOrder("buyer-1");

        assertEquals(2, orders.size());
        assertEquals("farmer-2", orders.get(0).sellerUserId());
        assertEquals("farmer-3", orders.get(1).sellerUserId());
        verify(customerOrderRepository, times(2)).save(any(CustomerOrder.class));
    }

    @Test
    void placeOrderNeedsASavedShippingAddress() {
        AppUser buyerWithoutAddress = AppUser.builder().userId("buyer-1").role(Roles.USER).isActive(true).build();
        when(appUserRepository.findById("buyer-1")).thenReturn(Optional.of(buyerWithoutAddress));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> customerOrderService.placeOrder("buyer-1"));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(customerOrderRepository, never()).save(any());
    }

    @Test
    void placeOrderRejectsAnEmptyCart() {
        when(appUserRepository.findById("buyer-1")).thenReturn(Optional.of(buyer()));
        when(cartItemRepository.findAllByBuyerUserIdForUpdate("buyer-1")).thenReturn(List.of());

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> customerOrderService.placeOrder("buyer-1"));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
    }

    @Test
    void placeOrderRejectsInsufficientStockWithoutCreatingOrderOrClearingCart() {
        when(appUserRepository.findById("buyer-1")).thenReturn(Optional.of(buyer()));
        when(cartItemRepository.findAllByBuyerUserIdForUpdate("buyer-1")).thenReturn(List.of(cartItem(12L, "2.000")));
        when(productRepository.findAllByIdInOrderByIdForUpdate(List.of(12L)))
                .thenReturn(List.of(product(12L, "farmer-2", "1.000")));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> customerOrderService.placeOrder("buyer-1"));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(customerOrderRepository, never()).save(any());
        verify(cartItemRepository, never()).deleteAllByBuyerUserId("buyer-1");
    }

    @Test
    void placeOrderRejectsABuyersOwnProduct() {
        when(appUserRepository.findById("buyer-1")).thenReturn(Optional.of(buyer()));
        when(cartItemRepository.findAllByBuyerUserIdForUpdate("buyer-1")).thenReturn(List.of(cartItem(12L, "1.000")));
        when(productRepository.findAllByIdInOrderByIdForUpdate(List.of(12L)))
                .thenReturn(List.of(product(12L, "buyer-1", "5.000")));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> customerOrderService.placeOrder("buyer-1"));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(customerOrderRepository, never()).save(any());
    }

    @Test
    void onlyOneOrderCanTakeTheLastUnit() {
        Product product = product(12L, "farmer-2", "1.000");
        when(appUserRepository.findById("buyer-1")).thenReturn(Optional.of(buyer()));
        when(cartItemRepository.findAllByBuyerUserIdForUpdate("buyer-1")).thenReturn(List.of(cartItem(12L, "1.000")));
        when(productRepository.findAllByIdInOrderByIdForUpdate(List.of(12L))).thenReturn(List.of(product));
        saveOrdersWithIds(901L);

        customerOrderService.placeOrder("buyer-1");
        ResponseStatusException second = assertThrows(ResponseStatusException.class,
                () -> customerOrderService.placeOrder("buyer-1"));

        assertEquals(new BigDecimal("0.000"), product.getQuantity());
        assertEquals(HttpStatus.CONFLICT, second.getStatusCode());
        verify(customerOrderRepository, times(1)).save(any(CustomerOrder.class));
    }

    @Test
    void buyerOrderHistoryListsPurchasedItems() {
        CustomerOrder order = CustomerOrder.builder()
                .id(900L)
                .buyerUserId("buyer-1")
                .sellerUserId("farmer-2")
                .status(OrderStatus.PLACED)
                .paymentStatus(PaymentStatus.PENDING_MANUAL)
                .totalAmount(new BigDecimal("40.00"))
                .build();
        when(appUserRepository.findById("buyer-1")).thenReturn(Optional.of(buyer()));
        when(customerOrderRepository.findAllByBuyerUserIdOrderByCreatedAtDesc("buyer-1")).thenReturn(List.of(order));
        when(customerOrderItemRepository.findAllByOrderIdOrderByIdAsc(900L)).thenReturn(List.of(orderItem(12L, "2.000")));

        var response = customerOrderService.getBuyerOrders("buyer-1").get(0);

        assertEquals(900L, response.orderId());
        assertEquals("farmer-2", response.sellerUserId());
        assertEquals(PaymentStatus.PENDING_MANUAL, response.paymentStatus());
        assertEquals(12L, response.items().get(0).productId());
        assertEquals(new BigDecimal("2.000"), response.items().get(0).quantity());
    }

    @Test
    void buyerCanCancelPlacedOrderAndStockIsRestored() {
        CustomerOrder order = CustomerOrder.builder()
                .id(900L)
                .buyerUserId("buyer-1")
                .sellerUserId("farmer-2")
                .status(OrderStatus.PLACED)
                .paymentStatus(PaymentStatus.PENDING_MANUAL)
                .totalAmount(new BigDecimal("40.00"))
                .build();
        Product product = product(12L, "farmer-2", "3.000");
        when(appUserRepository.findById("buyer-1")).thenReturn(Optional.of(buyer()));
        when(customerOrderRepository.findByIdAndBuyerUserIdForUpdate(900L, "buyer-1")).thenReturn(Optional.of(order));
        when(customerOrderItemRepository.findAllByOrderIdOrderByIdAsc(900L)).thenReturn(List.of(orderItem(12L, "2.000")));
        when(productRepository.findAllByIdInOrderByIdForUpdate(List.of(12L))).thenReturn(List.of(product));
        when(customerOrderRepository.save(order)).thenReturn(order);

        var response = customerOrderService.cancelOrder("buyer-1", 900L);

        assertEquals(OrderStatus.CANCELLED, response.status());
        assertEquals(new BigDecimal("5.000"), product.getQuantity());
        verify(productRepository).saveAll(any(Iterable.class));
    }

    @Test
    void buyerCannotCancelOnceTheSellerHasConfirmed() {
        CustomerOrder order = CustomerOrder.builder()
                .id(900L)
                .buyerUserId("buyer-1")
                .sellerUserId("farmer-2")
                .status(OrderStatus.CONFIRMED)
                .paymentStatus(PaymentStatus.PENDING_MANUAL)
                .build();
        when(appUserRepository.findById("buyer-1")).thenReturn(Optional.of(buyer()));
        when(customerOrderRepository.findByIdAndBuyerUserIdForUpdate(900L, "buyer-1")).thenReturn(Optional.of(order));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> customerOrderService.cancelOrder("buyer-1", 900L));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(customerOrderRepository, never()).save(any());
    }

    @Test
    void sellerMovesAnOrderThroughTheSteps() {
        CustomerOrder order = CustomerOrder.builder()
                .id(900L)
                .buyerUserId("buyer-1")
                .sellerUserId("farmer-2")
                .status(OrderStatus.PLACED)
                .build();
        when(appUserRepository.findById("farmer-2")).thenReturn(Optional.of(farmer()));
        when(customerOrderRepository.findByIdAndSellerUserIdForUpdate(900L, "farmer-2")).thenReturn(Optional.of(order));
        when(customerOrderRepository.save(order)).thenReturn(order);

        assertEquals(OrderStatus.CONFIRMED, customerOrderService.updateSellerStatus("farmer-2", 900L, OrderStatus.CONFIRMED).status());
        assertEquals(OrderStatus.PROCESSING, customerOrderService.updateSellerStatus("farmer-2", 900L, OrderStatus.PROCESSING).status());
        assertEquals(OrderStatus.SHIPPED, customerOrderService.updateSellerStatus("farmer-2", 900L, OrderStatus.SHIPPED).status());
        assertEquals(OrderStatus.DELIVERED, customerOrderService.updateSellerStatus("farmer-2", 900L, OrderStatus.DELIVERED).status());
    }

    @Test
    void sellerCannotSkipOrderStatusSteps() {
        CustomerOrder order = CustomerOrder.builder()
                .id(900L)
                .buyerUserId("buyer-1")
                .sellerUserId("farmer-2")
                .status(OrderStatus.PLACED)
                .build();
        when(appUserRepository.findById("farmer-2")).thenReturn(Optional.of(farmer()));
        when(customerOrderRepository.findByIdAndSellerUserIdForUpdate(900L, "farmer-2")).thenReturn(Optional.of(order));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> customerOrderService.updateSellerStatus("farmer-2", 900L, OrderStatus.SHIPPED));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(customerOrderRepository, never()).save(any());
    }

    @Test
    void sellerCanCancelPlacedOrderAndRestockProduct() {
        CustomerOrder order = CustomerOrder.builder()
                .id(900L)
                .buyerUserId("buyer-1")
                .sellerUserId("farmer-2")
                .status(OrderStatus.PLACED)
                .build();
        Product product = product(12L, "farmer-2", "3.000");
        when(appUserRepository.findById("farmer-2")).thenReturn(Optional.of(farmer()));
        when(customerOrderRepository.findByIdAndSellerUserIdForUpdate(900L, "farmer-2")).thenReturn(Optional.of(order));
        when(customerOrderItemRepository.findAllByOrderIdOrderByIdAsc(900L)).thenReturn(List.of(orderItem(12L, "2.000")));
        when(productRepository.findAllByIdInOrderByIdForUpdate(List.of(12L))).thenReturn(List.of(product));
        when(customerOrderRepository.save(order)).thenReturn(order);

        var response = customerOrderService.updateSellerStatus("farmer-2", 900L, OrderStatus.CANCELLED);

        assertEquals(OrderStatus.CANCELLED, response.status());
        assertEquals(new BigDecimal("5.000"), product.getQuantity());
        verify(productRepository).saveAll(any(Iterable.class));
    }

    // Gives every saved order the next id, starting at firstId.
    private void saveOrdersWithIds(long firstId) {
        AtomicLong nextId = new AtomicLong(firstId);
        when(customerOrderRepository.save(any(CustomerOrder.class))).thenAnswer(invocation -> {
            CustomerOrder order = invocation.getArgument(0);
            order.setId(nextId.getAndIncrement());
            return order;
        });
    }

    private CartItem cartItem(Long productId, String quantity) {
        return CartItem.builder().buyerUserId("buyer-1").productId(productId).quantity(new BigDecimal(quantity)).build();
    }

    private CustomerOrderItem orderItem(Long productId, String quantity) {
        return CustomerOrderItem.builder()
                .orderId(900L)
                .productId(productId)
                .productName("Tomato")
                .unit("kg")
                .quantity(new BigDecimal(quantity))
                .unitPrice(new BigDecimal("20.00"))
                .lineTotal(new BigDecimal("20.00").multiply(new BigDecimal(quantity)))
                .build();
    }

    private AppUser farmer() {
        return AppUser.builder().userId("farmer-2").role(Roles.FARMER).isActive(true).build();
    }

    private AppUser buyer() {
        return AppUser.builder()
                .userId("buyer-1")
                .role(Roles.USER)
                .isActive(true)
                .address(Address.builder()
                        .line1("12 Main Road")
                        .line2("Apartment 4")
                        .city("Pune")
                        .state("Maharashtra")
                        .pincode("411001")
                        .build())
                .build();
    }

    private Product product(Long id, String ownerUserId, String quantity) {
        return Product.builder()
                .id(id)
                .ownerUserId(ownerUserId)
                .name("Tomato")
                .price(new BigDecimal("20.00"))
                .quantity(new BigDecimal(quantity))
                .unit("kg")
                .build();
    }
}
